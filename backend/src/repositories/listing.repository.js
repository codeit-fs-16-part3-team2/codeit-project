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

// ISS-BE-03(P0) 범위에서는 canceledAt IS NULL, soldOut 필터, newest 커서 조건만 구성한다.
// ISS-BE-07(P1)에서 q, grade·genre·description 필터, oldest·priceAsc·priceDesc 정렬을 추가할 때 함께 확장한다.
function buildListingsWhere({ soldOut, cursor }) {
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

  return { AND: conditions };
}

function getListingsOrderBy() {
  return [{ createdAt: 'desc' }, { id: 'desc' }];
}

async function findListings({ soldOut, cursor, limit }) {
  return prisma.listing.findMany({
    where: buildListingsWhere({ soldOut, cursor }),
    include: listingDetailInclude,
    orderBy: getListingsOrderBy(),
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
