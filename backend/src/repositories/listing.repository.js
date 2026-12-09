const prisma = require('../config/prisma');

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
    const cursorValue = cursor[field];
    conditions.push({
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
  preparePurchase,
}) {
  return prisma.$transaction(async (tx) => {
    const lockedListings = await tx.$queryRaw`
      SELECT id
      FROM listings
      WHERE id = ${listingId}::uuid
      FOR UPDATE
    `;

    if (lockedListings.length === 0) {
      return null;
    }

    const listing = await tx.listing.findUnique({
      where: { id: listingId },
      include: listingDetailInclude,
    });

    if (!listing) {
      return null;
    }

    const sellerId = listing.inventory.userId;
    const userIds = [buyerId, sellerId].sort();
    await tx.$queryRaw`
      SELECT id
      FROM users
      WHERE id IN (${userIds[0]}::uuid, ${userIds[1]}::uuid)
      ORDER BY id
      FOR UPDATE
    `;

    const buyer = await tx.user.findUnique({
      where: { id: buyerId },
      select: { pointBalance: true },
    });
    const totalPrice = preparePurchase(listing, buyer.pointBalance);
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
      await tx.exchangeOffer.updateMany({
        where: { listingId, status: 'PENDING' },
        data: { status: 'CLOSED_SOLD_OUT', resolvedAt: now },
      });
      notifications.push({
        recipientId: sellerId,
        listingId,
        kind: 'SOLD_OUT',
        message: '판매 중인 포토카드가 품절되었습니다.',
      });
      const proposerIds = [
        ...new Set(pendingOffers.map((offer) => offer.offeredInventory.userId)),
      ];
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
      SELECT id
      FROM inventories
      WHERE id = ${inventoryId}::uuid AND user_id = ${userId}::uuid
      FOR UPDATE
    `;

    if (lockedRows.length === 0) {
      return null;
    }

    const inventory = await tx.inventory.findUnique({
      where: { id: inventoryId },
      include: {
        photoCard: true,
        listings: {
          where: {
            canceledAt: null,
            remainingQuantity: { gt: 0 },
          },
          select: {
            remainingQuantity: true,
          },
        },
        exchangeOffers: {
          where: {
            status: 'PENDING',
          },
          select: {
            id: true,
          },
        },
      },
    });

    if (!inventory) {
      return null;
    }

    const listingData = prepareListingData(inventory);

    return tx.listing.create({
      data: listingData,
      include: listingDetailInclude,
    });
  });
}

async function lockAndFindListing(tx, listingId) {
  const lockedListings = await tx.$queryRaw`
    SELECT id
    FROM listings
    WHERE id = ${listingId}::uuid
    FOR UPDATE
  `;

  if (lockedListings.length === 0) {
    return null;
  }

  return tx.listing.findUnique({
    where: { id: listingId },
    include: listingDetailInclude,
  });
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
      include: listingDetailInclude,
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

    return updatedListing;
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
    const pendingOffers = await tx.exchangeOffer.findMany({
      where: { listingId, status: 'PENDING' },
      select: {
        id: true,
        offeredInventory: {
          select: {
            userId: true,
          },
        },
      },
    });

    const canceledListing = await tx.listing.update({
      where: { id: listingId },
      data: { canceledAt: now },
      include: listingDetailInclude,
    });

    if (pendingOffers.length > 0) {
      await tx.exchangeOffer.updateMany({
        where: { listingId, status: 'PENDING' },
        data: {
          status: 'CLOSED_LISTING_CANCELED',
          resolvedAt: now,
        },
      });

      const recipientIds = [
        ...new Set(pendingOffers.map((offer) => offer.offeredInventory.userId)),
      ];

      await tx.notification.createMany({
        data: recipientIds.map((recipientId) => ({
          recipientId,
          listingId,
          kind: 'LISTING_CANCELED',
          message: '교환을 제안한 판매글이 취소되었습니다.',
        })),
      });
    }

    return canceledListing;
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
