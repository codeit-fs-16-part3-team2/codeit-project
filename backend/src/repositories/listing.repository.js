const prisma = require('../config/prisma');
const { closePendingOffersForListing } = require('./exchange-offer.repository');

const listingDetailInclude = {
  inventory: {
    include: {
      photoCard: true,
      user: {
        select: {
          id: true,
          nickname: true,
        },
      },
    },
  },
};

const SORT_CONFIG = {
  newest: {
    field: 'createdAt',
    direction: 'desc',
    operator: 'lt',
  },
  oldest: {
    field: 'createdAt',
    direction: 'asc',
    operator: 'gt',
  },
  priceAsc: {
    field: 'unitPrice',
    direction: 'asc',
    operator: 'gt',
  },
  priceDesc: {
    field: 'unitPrice',
    direction: 'desc',
    operator: 'lt',
  },
};

function escapeLikeWildcards(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

function buildListingsWhere({ q, filterBy, filterValue, sort, cursor }) {
  const conditions = [{ canceledAt: null }];
  const photoCardConditions = {};

  if (q !== undefined) {
    photoCardConditions.name = {
      contains: escapeLikeWildcards(q),
      mode: 'insensitive',
    };
  }

  if (filterBy === 'grade') {
    photoCardConditions.grade = filterValue;
  } else if (filterBy === 'genre') {
    photoCardConditions.genre = filterValue;
  } else if (filterBy === 'description') {
    photoCardConditions.description = {
      contains: escapeLikeWildcards(filterValue),
      mode: 'insensitive',
    };
  } else if (filterBy === 'soldOut') {
    conditions.push(
      filterValue === 'true'
        ? { remainingQuantity: 0 }
        : { remainingQuantity: { gt: 0 } },
    );
  }

  if (Object.keys(photoCardConditions).length > 0) {
    conditions.push({
      inventory: {
        photoCard: photoCardConditions,
      },
    });
  }

  if (cursor) {
    const { field, operator } = SORT_CONFIG[sort] || SORT_CONFIG.newest;
    const rangeOperator = operator === 'lt' ? 'lte' : 'gte';
    const cursorValue = cursor[field];
    conditions.push({
      [field]: { [rangeOperator]: cursorValue },
      OR: [
        { [field]: { [operator]: cursorValue } },
        { [field]: cursorValue, id: { [operator]: cursor.id } },
      ],
    });
  }

  return { AND: conditions };
}

function getListingsOrderBy(sort) {
  const { field, direction } = SORT_CONFIG[sort] || SORT_CONFIG.newest;
  return [{ [field]: direction }, { id: direction }];
}

async function findListings({ q, filterBy, filterValue, sort, cursor, limit }) {
  return prisma.listing.findMany({
    where: buildListingsWhere({ q, filterBy, filterValue, sort, cursor }),
    include: listingDetailInclude,
    orderBy: getListingsOrderBy(sort),
    take: limit + 1,
  });
}

async function findListingById(listingId) {
  return prisma.listing.findUnique({
    where: { id: listingId },
    include: listingDetailInclude,
  });
}

async function purchaseListingWithLocks({
  listingId,
  buyerId,
  quantity,
  validateListing,
  validateBuyerBalance,
}) {
  return prisma.$transaction(async (tx) => {
    const lockedListings = await tx.$queryRaw`
      SELECT
        listing.id::text AS id,
        listing.inventory_id::text AS "inventoryId",
        listing.unit_price AS "unitPrice",
        listing.remaining_quantity AS "remainingQuantity",
        listing.canceled_at AS "canceledAt",
        inventory.user_id::text AS "sellerId",
        inventory.photo_card_id::text AS "photoCardId"
      FROM listings AS listing
      JOIN inventories AS inventory ON inventory.id = listing.inventory_id
      WHERE listing.id = ${listingId}::uuid
      FOR UPDATE OF listing
    `;

    if (lockedListings.length === 0) {
      return null;
    }

    const listingRow = lockedListings[0];
    const listing = {
      id: listingRow.id,
      inventoryId: listingRow.inventoryId,
      unitPrice: listingRow.unitPrice,
      remainingQuantity: listingRow.remainingQuantity,
      canceledAt: listingRow.canceledAt,
      inventory: {
        userId: listingRow.sellerId,
        photoCardId: listingRow.photoCardId,
      },
    };
    const totalPrice = validateListing(listing);

    const sellerId = listing.inventory.userId;
    const userIds = [buyerId, sellerId].sort();
    const lockedUsers = await tx.$queryRaw`
      SELECT id::text AS id, point_balance AS "pointBalance"
      FROM users
      WHERE id IN (${userIds[0]}::uuid, ${userIds[1]}::uuid)
      ORDER BY id
      FOR UPDATE
    `;

    const buyer = lockedUsers.find((user) => user.id === buyerId);
    validateBuyerBalance(totalPrice, buyer.pointBalance);
    const now = new Date();

    const updatedBuyer = totalPrice > 0
      ? await tx.user.update({
          where: { id: buyerId },
          data: { pointBalance: { decrement: totalPrice } },
          select: { pointBalance: true },
        })
      : buyer;

    await tx.inventory.update({
      where: { id: listing.inventoryId },
      data: { ownedQuantity: { decrement: quantity } },
    });
    await tx.inventory.upsert({
      where: {
        userId_photoCardId: {
          userId: buyerId,
          photoCardId: listing.inventory.photoCardId,
        },
      },
      create: {
        userId: buyerId,
        photoCardId: listing.inventory.photoCardId,
        ownedQuantity: quantity,
        lastAcquiredAt: now,
      },
      update: {
        ownedQuantity: { increment: quantity },
        lastAcquiredAt: now,
      },
    });

    if (totalPrice > 0) {
      await tx.user.update({
        where: { id: sellerId },
        data: { pointBalance: { increment: totalPrice } },
      });
    }

    const purchase = await tx.purchase.create({
      data: {
        listingId,
        buyerId,
        quantity,
        unitPrice: listing.unitPrice,
      },
    });

    if (totalPrice > 0) {
      await tx.pointEntry.createMany({
        data: [
          {
            userId: buyerId,
            purchaseId: purchase.id,
            kind: 'PURCHASE_DEBIT',
            amount: -totalPrice,
          },
          {
            userId: sellerId,
            purchaseId: purchase.id,
            kind: 'SALE_CREDIT',
            amount: totalPrice,
          },
        ],
      });
    }

    const updatedListing = await tx.listing.update({
      where: { id: listingId },
      data: { remainingQuantity: { decrement: quantity } },
      select: { remainingQuantity: true },
    });

    const notifications = [
      {
        recipientId: buyerId,
        listingId,
        kind: 'PURCHASE_COMPLETED',
        message: '구매가 완료되었습니다.',
      },
      {
        recipientId: sellerId,
        listingId,
        kind: 'SALE_COMPLETED',
        message: '판매가 완료되었습니다.',
      },
    ];

    if (updatedListing.remainingQuantity === 0) {
      const proposerIds = await closePendingOffersForListing(tx, {
        listingId,
        status: 'CLOSED_SOLD_OUT',
        resolvedAt: now,
      });
      notifications.push({
        recipientId: sellerId,
        listingId,
        kind: 'SOLD_OUT',
        message: '판매 중인 포토카드가 품절되었습니다.',
      });
      notifications.push(
        ...proposerIds.map((recipientId) => ({
          recipientId,
          listingId,
          kind: 'SOLD_OUT',
          message: '교환을 제안한 판매글이 품절되었습니다.',
        })),
      );
    }

    await tx.notification.createMany({ data: notifications });

    return {
      id: purchase.id,
      listingId: purchase.listingId,
      quantity: purchase.quantity,
      unitPrice: purchase.unitPrice,
      totalPrice,
      buyerPointBalance: updatedBuyer.pointBalance,
      listingRemainingQuantity: updatedListing.remainingQuantity,
      createdAt: purchase.createdAt.toISOString(),
    };
  });
}

async function createListingWithInventoryLock({ inventoryId, userId, prepareListingData }) {
  return prisma.$transaction(async (tx) => {
    const lockedRows = await tx.$queryRaw`
      SELECT
        inventory.id::text AS id,
        inventory.user_id::text AS "userId",
        inventory.photo_card_id::text AS "photoCardId",
        inventory.owned_quantity AS "ownedQuantity",
        seller.nickname AS "sellerNickname",
        photo_card.name AS "cardName",
        photo_card.minimum_price AS "cardMinimumPrice",
        photo_card.grade AS "cardGrade",
        photo_card.issued_quantity AS "cardIssuedQuantity",
        photo_card.genre AS "cardGenre",
        photo_card.description AS "cardDescription",
        photo_card.image_url AS "cardImageUrl",
        COALESCE(active_listings.quantity, 0)::int AS "activeListingQuantity",
        COALESCE(pending_exchanges.count, 0)::int AS "pendingExchangeQuantity"
      FROM inventories AS inventory
      JOIN photo_cards AS photo_card ON photo_card.id = inventory.photo_card_id
      JOIN users AS seller ON seller.id = inventory.user_id
      LEFT JOIN LATERAL (
        SELECT SUM(listing.remaining_quantity) AS quantity
        FROM listings AS listing
        WHERE listing.inventory_id = inventory.id
          AND listing.canceled_at IS NULL
          AND listing.remaining_quantity > 0
      ) AS active_listings ON TRUE
      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS count
        FROM exchange_offers AS exchange_offer
        WHERE exchange_offer.offered_inventory_id = inventory.id
          AND exchange_offer.status = 'PENDING'
      ) AS pending_exchanges ON TRUE
      WHERE inventory.id = ${inventoryId}::uuid
        AND inventory.user_id = ${userId}::uuid
      FOR UPDATE OF inventory
    `;

    if (lockedRows.length === 0) {
      return null;
    }

    const row = lockedRows[0];
    const inventory = {
      id: row.id,
      userId: row.userId,
      photoCardId: row.photoCardId,
      ownedQuantity: row.ownedQuantity,
      activeListingQuantity: row.activeListingQuantity,
      pendingExchangeQuantity: row.pendingExchangeQuantity,
      user: {
        id: row.userId,
        nickname: row.sellerNickname,
      },
      photoCard: {
        id: row.photoCardId,
        name: row.cardName,
        minimumPrice: row.cardMinimumPrice,
        grade: row.cardGrade,
        issuedQuantity: row.cardIssuedQuantity,
        genre: row.cardGenre,
        description: row.cardDescription,
        imageUrl: row.cardImageUrl,
      },
    };

    const listingData = prepareListingData(inventory);
    const createdListing = await tx.listing.create({ data: listingData });

    return {
      ...createdListing,
      inventory,
    };
  });
}

async function lockAndFindListing(tx, listingId) {
  const lockedListings = await tx.$queryRaw`
    SELECT
      listing.id::text AS id,
      listing.inventory_id::text AS "inventoryId",
      listing.unit_price AS "unitPrice",
      listing.remaining_quantity AS "remainingQuantity",
      listing.wanted_grade AS "wantedGrade",
      listing.wanted_genre AS "wantedGenre",
      listing.wanted_description AS "wantedDescription",
      listing.canceled_at AS "canceledAt",
      listing.created_at AS "createdAt",
      inventory.user_id::text AS "sellerId",
      inventory.photo_card_id::text AS "photoCardId",
      seller.nickname AS "sellerNickname",
      photo_card.name AS "cardName",
      photo_card.minimum_price AS "cardMinimumPrice",
      photo_card.grade AS "cardGrade",
      photo_card.issued_quantity AS "cardIssuedQuantity",
      photo_card.genre AS "cardGenre",
      photo_card.description AS "cardDescription",
      photo_card.image_url AS "cardImageUrl"
    FROM listings AS listing
    JOIN inventories AS inventory ON inventory.id = listing.inventory_id
    JOIN photo_cards AS photo_card ON photo_card.id = inventory.photo_card_id
    JOIN users AS seller ON seller.id = inventory.user_id
    WHERE listing.id = ${listingId}::uuid
    FOR UPDATE OF listing
  `;

  if (lockedListings.length === 0) {
    return null;
  }

  const row = lockedListings[0];
  return {
    id: row.id,
    inventoryId: row.inventoryId,
    unitPrice: row.unitPrice,
    remainingQuantity: row.remainingQuantity,
    wantedGrade: row.wantedGrade,
    wantedGenre: row.wantedGenre,
    wantedDescription: row.wantedDescription,
    canceledAt: row.canceledAt,
    createdAt: row.createdAt,
    inventory: {
      id: row.inventoryId,
      userId: row.sellerId,
      photoCardId: row.photoCardId,
      user: {
        id: row.sellerId,
        nickname: row.sellerNickname,
      },
      photoCard: {
        id: row.photoCardId,
        name: row.cardName,
        minimumPrice: row.cardMinimumPrice,
        grade: row.cardGrade,
        issuedQuantity: row.cardIssuedQuantity,
        genre: row.cardGenre,
        description: row.cardDescription,
        imageUrl: row.cardImageUrl,
      },
    },
  };
}

async function updateListingWithLock({ listingId, prepareUpdateData }) {
  return prisma.$transaction(async (tx) => {
    const listing = await lockAndFindListing(tx, listingId);
    if (!listing) {
      return null;
    }

    const updateData = prepareUpdateData(listing);
    const changedFields = [
      'unitPrice',
      'wantedGrade',
      'wantedGenre',
      'wantedDescription',
    ].filter((field) =>
      Object.prototype.hasOwnProperty.call(updateData, field) &&
      updateData[field] !== listing[field]
    );

    const updatedListing = await tx.listing.update({
      where: { id: listingId },
      data: updateData,
    });

    if (changedFields.length > 0) {
      const pendingOffers = await tx.exchangeOffer.findMany({
        where: { listingId, status: 'PENDING' },
        select: {
          offeredInventory: {
            select: {
              userId: true,
            },
          },
        },
      });
      const recipientIds = [
        ...new Set(pendingOffers.map((offer) => offer.offeredInventory.userId)),
      ];

      if (recipientIds.length > 0) {
        await tx.notification.createMany({
          data: recipientIds.map((recipientId) => ({
            recipientId,
            listingId,
            kind: 'LISTING_UPDATED',
            message: '교환을 기다리는 판매글의 정보가 변경되었습니다.',
          })),
        });
      }
    }

    return {
      ...updatedListing,
      inventory: listing.inventory,
    };
  });
}

async function cancelListingWithLock({ listingId, validateCancel }) {
  return prisma.$transaction(async (tx) => {
    const listing = await lockAndFindListing(tx, listingId);
    if (!listing) {
      return null;
    }

    validateCancel(listing);

    const now = new Date();
    const canceledListing = await tx.listing.update({
      where: { id: listingId },
      data: { canceledAt: now },
    });

    const recipientIds = await closePendingOffersForListing(tx, {
      listingId,
      status: 'CLOSED_LISTING_CANCELED',
      resolvedAt: now,
    });

    if (recipientIds.length > 0) {
      await tx.notification.createMany({
        data: recipientIds.map((recipientId) => ({
          recipientId,
          listingId,
          kind: 'LISTING_CANCELED',
          message: '교환을 제안한 판매글이 취소되었습니다.',
        })),
      });
    }

    return {
      ...canceledListing,
      inventory: listing.inventory,
    };
  });
}

module.exports = {
  findListings,
  findListingById,
  createListingWithInventoryLock,
  purchaseListingWithLocks,
  updateListingWithLock,
  cancelListingWithLock,
};
