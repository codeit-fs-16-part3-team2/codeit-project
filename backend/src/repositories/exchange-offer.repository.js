const prisma = require('../config/prisma');

const exchangeOfferDetailInclude = {
  offeredInventory: {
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

async function closePendingOffersForListing(tx, { listingId, status, resolvedAt }) {
  const closedProposers = await tx.$queryRaw`
    UPDATE exchange_offers AS offer
    SET status = ${status}::exchange_offer_status, resolved_at = ${resolvedAt}
    FROM inventories AS offered_inventory
    WHERE offer.listing_id = ${listingId}::uuid
      AND offer.status = 'PENDING'
      AND offered_inventory.id = offer.offered_inventory_id
    RETURNING offered_inventory.user_id::text AS "userId"
  `;

  return [...new Set(closedProposers.map((row) => row.userId))];
}

async function findListingForOffers(listingId) {
  return prisma.listing.findUnique({
    where: { id: listingId },
    select: {
      id: true,
      canceledAt: true,
      inventory: {
        select: {
          userId: true,
        },
      },
    },
  });
}

async function findExchangeOffersByListing({ listingId, proposerId }) {
  const where = proposerId
    ? {
        listingId,
        offeredInventory: {
          userId: proposerId,
        },
      }
    : { listingId };

  return prisma.exchangeOffer.findMany({
    where,
    include: exchangeOfferDetailInclude,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });
}

async function createExchangeOfferWithLocks({
  listingId,
  proposerId,
  offeredInventoryId,
  validateListing,
  validateProposal,
}) {
  return prisma.$transaction(async (tx) => {
    const lockedListings = await tx.$queryRaw`
      SELECT
        listing.id::text AS id,
        listing.canceled_at AS "canceledAt",
        listing.remaining_quantity AS "remainingQuantity",
        inventory.user_id::text AS "sellerId",
        inventory.photo_card_id::text AS "photoCardId"
      FROM listings AS listing
      JOIN inventories AS inventory ON inventory.id = listing.inventory_id
      WHERE listing.id = ${listingId}::uuid
      FOR UPDATE OF listing
    `;

    if (lockedListings.length === 0) {
      return { status: 'LISTING_NOT_FOUND' };
    }

    const listingRow = lockedListings[0];
    const listing = {
      id: listingRow.id,
      canceledAt: listingRow.canceledAt,
      remainingQuantity: listingRow.remainingQuantity,
      inventory: {
        userId: listingRow.sellerId,
        photoCardId: listingRow.photoCardId,
      },
    };

    validateListing(listing);

    const lockedInventories = await tx.$queryRaw`
      SELECT
        inventory.id::text AS id,
        inventory.photo_card_id::text AS "photoCardId",
        inventory.owned_quantity AS "ownedQuantity",
        COALESCE(active_listings.quantity, 0)::int AS "activeListingQuantity",
        COALESCE(pending_exchanges.count, 0)::int AS "pendingExchangeQuantity"
      FROM inventories AS inventory
      LEFT JOIN LATERAL (
        SELECT SUM(l.remaining_quantity) AS quantity
        FROM listings AS l
        WHERE l.inventory_id = inventory.id
          AND l.canceled_at IS NULL
          AND l.remaining_quantity > 0
      ) AS active_listings ON TRUE
      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS count
        FROM exchange_offers AS eo
        WHERE eo.offered_inventory_id = inventory.id
          AND eo.status = 'PENDING'
      ) AS pending_exchanges ON TRUE
      WHERE inventory.id = ${offeredInventoryId}::uuid
        AND inventory.user_id = ${proposerId}::uuid
      FOR UPDATE OF inventory
    `;

    if (lockedInventories.length === 0) {
      return { status: 'INVENTORY_NOT_FOUND' };
    }

    const offeredInventory = lockedInventories[0];

    validateProposal(listing, offeredInventory);

    const offer = await tx.exchangeOffer.create({
      data: {
        listingId,
        offeredInventoryId,
        status: 'PENDING',
      },
      include: exchangeOfferDetailInclude,
    });

    await tx.notification.create({
      data: {
        recipientId: listing.inventory.userId,
        listingId,
        kind: 'EXCHANGE_OFFER_RECEIVED',
        message: '새로운 교환 제안이 도착했습니다.',
      },
    });

    return { status: 'CREATED', offer };
  });
}

async function lockOfferWithListing(tx, offerId) {
  const offerRef = await tx.exchangeOffer.findUnique({
    where: { id: offerId },
    select: { listingId: true },
  });

  if (!offerRef) {
    return null;
  }

  const lockedListings = await tx.$queryRaw`
    SELECT
      listing.id::text AS id,
      listing.inventory_id::text AS "inventoryId",
      listing.canceled_at AS "canceledAt",
      listing.remaining_quantity AS "remainingQuantity",
      inventory.user_id::text AS "sellerId",
      inventory.photo_card_id::text AS "photoCardId"
    FROM listings AS listing
    JOIN inventories AS inventory ON inventory.id = listing.inventory_id
    WHERE listing.id = ${offerRef.listingId}::uuid
    FOR UPDATE OF listing
  `;

  if (lockedListings.length === 0) {
    return null;
  }

  const lockedOffers = await tx.$queryRaw`
    SELECT
      offer.id::text AS id,
      offer.listing_id::text AS "listingId",
      offer.offered_inventory_id::text AS "offeredInventoryId",
      offer.status::text AS status,
      offered_inventory.user_id::text AS "proposerId",
      offered_inventory.photo_card_id::text AS "offeredPhotoCardId"
    FROM exchange_offers AS offer
    JOIN inventories AS offered_inventory
      ON offered_inventory.id = offer.offered_inventory_id
    WHERE offer.id = ${offerId}::uuid
    FOR UPDATE OF offer
  `;

  if (lockedOffers.length === 0) {
    return null;
  }

  const listingRow = lockedListings[0];
  const offerRow = lockedOffers[0];

  return {
    id: offerRow.id,
    listingId: offerRow.listingId,
    offeredInventoryId: offerRow.offeredInventoryId,
    status: offerRow.status,
    offeredInventory: {
      id: offerRow.offeredInventoryId,
      userId: offerRow.proposerId,
      photoCardId: offerRow.offeredPhotoCardId,
    },
    listing: {
      id: listingRow.id,
      inventoryId: listingRow.inventoryId,
      canceledAt: listingRow.canceledAt,
      remainingQuantity: listingRow.remainingQuantity,
      inventory: {
        id: listingRow.inventoryId,
        userId: listingRow.sellerId,
        photoCardId: listingRow.photoCardId,
      },
    },
  };
}

async function approveExchangeOfferWithLocks({ offerId, validateApprove }) {
  return prisma.$transaction(async (tx) => {
    const offer = await lockOfferWithListing(tx, offerId);
    if (!offer) {
      return null;
    }

    validateApprove(offer);

    const sellerInventoryId = offer.listing.inventoryId;
    const proposerInventoryId = offer.offeredInventoryId;
    const inventoryIds = [sellerInventoryId, proposerInventoryId].sort();

    await tx.$queryRaw`
      SELECT id
      FROM inventories
      WHERE id IN (${inventoryIds[0]}::uuid, ${inventoryIds[1]}::uuid)
      ORDER BY id
      FOR UPDATE
    `;

    const now = new Date();
    const sellerId = offer.listing.inventory.userId;
    const proposerId = offer.offeredInventory.userId;
    const listingCardId = offer.listing.inventory.photoCardId;
    const offeredCardId = offer.offeredInventory.photoCardId;

    await tx.inventory.update({
      where: { id: sellerInventoryId },
      data: { ownedQuantity: { decrement: 1 } },
    });

    await tx.inventory.update({
      where: { id: proposerInventoryId },
      data: { ownedQuantity: { decrement: 1 } },
    });

    await tx.inventory.upsert({
      where: {
        userId_photoCardId: {
          userId: sellerId,
          photoCardId: offeredCardId,
        },
      },
      create: {
        userId: sellerId,
        photoCardId: offeredCardId,
        ownedQuantity: 1,
        lastAcquiredAt: now,
      },
      update: {
        ownedQuantity: { increment: 1 },
        lastAcquiredAt: now,
      },
    });

    await tx.inventory.upsert({
      where: {
        userId_photoCardId: {
          userId: proposerId,
          photoCardId: listingCardId,
        },
      },
      create: {
        userId: proposerId,
        photoCardId: listingCardId,
        ownedQuantity: 1,
        lastAcquiredAt: now,
      },
      update: {
        ownedQuantity: { increment: 1 },
        lastAcquiredAt: now,
      },
    });

    const updatedListing = await tx.listing.update({
      where: { id: offer.listingId },
      data: { remainingQuantity: { decrement: 1 } },
      select: { remainingQuantity: true },
    });

    const updatedOffer = await tx.exchangeOffer.update({
      where: { id: offerId },
      data: {
        status: 'APPROVED',
        resolvedAt: now,
      },
      include: exchangeOfferDetailInclude,
    });

    const notifications = [
      {
        recipientId: proposerId,
        listingId: offer.listingId,
        kind: 'EXCHANGE_APPROVED',
        message: '교환 제안이 승인되었습니다.',
      },
    ];

    if (updatedListing.remainingQuantity === 0) {
      const proposerIds = await closePendingOffersForListing(tx, {
        listingId: offer.listingId,
        status: 'CLOSED_SOLD_OUT',
        resolvedAt: now,
      });

      notifications.push({
        recipientId: sellerId,
        listingId: offer.listingId,
        kind: 'SOLD_OUT',
        message: '판매 중인 포토카드가 품절되었습니다.',
      });
      notifications.push(
        ...proposerIds.map((recipientId) => ({
          recipientId,
          listingId: offer.listingId,
          kind: 'SOLD_OUT',
          message: '교환을 제안한 판매글이 품절되었습니다.',
        })),
      );
    }

    await tx.notification.createMany({ data: notifications });

    return updatedOffer;
  });
}

async function resolveExchangeOfferWithLock({
  offerId,
  nextStatus,
  validateResolve,
  notification,
}) {
  return prisma.$transaction(async (tx) => {
    const offer = await lockOfferWithListing(tx, offerId);
    if (!offer) {
      return null;
    }

    validateResolve(offer);

    const now = new Date();
    const updatedOffer = await tx.exchangeOffer.update({
      where: { id: offerId },
      data: {
        status: nextStatus,
        resolvedAt: now,
      },
      include: exchangeOfferDetailInclude,
    });

    if (notification) {
      await tx.notification.create({
        data: {
          recipientId: notification.getRecipientId(offer),
          listingId: offer.listingId,
          kind: notification.kind,
          message: notification.message,
        },
      });
    }

    return updatedOffer;
  });
}

module.exports = {
  closePendingOffersForListing,
  findListingForOffers,
  findExchangeOffersByListing,
  createExchangeOfferWithLocks,
  approveExchangeOfferWithLocks,
  resolveExchangeOfferWithLock,
};
