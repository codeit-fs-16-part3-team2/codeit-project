const prisma = require('../config/prisma');

async function findUserInventories(userId) {
  return prisma.inventory.findMany({
    where: {
      userId,
      ownedQuantity: { gt: 0 },
    },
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
    orderBy: [{ lastAcquiredAt: 'desc' }, { id: 'asc' }],
  });
}

module.exports = { findUserInventories };
