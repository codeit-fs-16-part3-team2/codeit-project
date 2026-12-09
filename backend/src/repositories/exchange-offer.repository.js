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
  listing: {
    include: {
      inventory: {
        include: {
          user: {
            select: {
              id: true,
              nickname: true,
            },
          },
        },
      },
    },
  },
};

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
      SELECT id
      FROM listings
      WHERE id = ${listingId}::uuid
      FOR UPDATE
    `;

    if (lockedListings.length === 0) {
      return { status: 'LISTING_NOT_FOUND' };
    }

    const listing = await tx.listing.findUnique({
      where: { id: listingId },
      include: {
        inventory: {
          select: {
            userId: true,
            photoCardId: true,
          },
        },
      },
    });

    if (!listing) {
      return { status: 'LISTING_NOT_FOUND' };
    }

    validateListing(listing);

    const lockedInventories = await tx.$queryRaw`
      SELECT id
      FROM inventories
      WHERE id = ${offeredInventoryId}::uuid AND user_id = ${proposerId}::uuid
      FOR UPDATE
    `;

    if (lockedInventories.length === 0) {
      return { status: 'INVENTORY_NOT_FOUND' };
    }

    const offeredInventory = await tx.inventory.findUnique({
      where: { id: offeredInventoryId },
      include: {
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

    if (!offeredInventory) {
      return { status: 'INVENTORY_NOT_FOUND' };
    }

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

  await tx.$queryRaw`
    SELECT id
    FROM listings
    WHERE id = ${offerRef.listingId}::uuid
    FOR UPDATE
  `;

  const lockedOffers = await tx.$queryRaw`
    SELECT id
    FROM exchange_offers
    WHERE id = ${offerId}::uuid
    FOR UPDATE
  `;

  if (lockedOffers.length === 0) {
    return null;
  }

  return tx.exchangeOffer.findUnique({
    where: { id: offerId },
    include: exchangeOfferDetailInclude,
  });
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
      const pendingOffers = await tx.exchangeOffer.findMany({
        where: { listingId: offer.listingId, status: 'PENDING' },
        select: {
          id: true,
          offeredInventory: {
            select: {
              userId: true,
            },
          },
        },
      });
      await tx.exchangeOffer.updateMany({
        where: { listingId: offer.listingId, status: 'PENDING' },
        data: {
          status: 'CLOSED_SOLD_OUT',
          resolvedAt: now,
        },
      });

      notifications.push({
        recipientId: sellerId,
        listingId: offer.listingId,
        kind: 'SOLD_OUT',
        message: '판매 중인 포토카드가 품절되었습니다.',
      });
      const proposerIds = [
        ...new Set(
          pendingOffers
            .filter((pendingOffer) => pendingOffer.id !== offerId)
            .map((pendingOffer) => pendingOffer.offeredInventory.userId),
        ),
      ];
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
  findListingForOffers,
  findExchangeOffersByListing,
  createExchangeOfferWithLocks,
  approveExchangeOfferWithLocks,
  resolveExchangeOfferWithLock,
};
