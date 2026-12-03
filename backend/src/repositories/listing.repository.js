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

async function findListings({ soldOut, cursor, limit }) {
  const conditions = [{ canceledAt: null }];

  if (soldOut === true) {
    conditions.push({ remainingQuantity: 0 });
  } else if (soldOut === false) {
    conditions.push({ remainingQuantity: { gt: 0 } });
  }

  if (cursor) {
    conditions.push({
      OR: [
        { createdAt: { lt: cursor.createdAt } },
        { createdAt: cursor.createdAt, id: { lt: cursor.id } },
      ],
    });
  }

  return prisma.listing.findMany({
    where: { AND: conditions },
    include: listingDetailInclude,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit + 1,
  });
}

async function findListingById(listingId) {
  return prisma.listing.findUnique({
    where: { id: listingId },
    include: listingDetailInclude,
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

module.exports = {
  findListings,
  findListingById,
  createListingWithInventoryLock,
};
