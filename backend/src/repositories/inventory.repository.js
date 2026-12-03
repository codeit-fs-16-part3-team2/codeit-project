const prisma = require('../config/prisma');

// ISS-BE-03(P0)에서는 Prisma ORM 조회를 유지한다.
// 보유 카드 수가 늘어날 때의 visibleQuantity > 0 DB 필터·페이지네이션 최적화는 ISS-BE-08(P1)에서 함께 다룬다.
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
