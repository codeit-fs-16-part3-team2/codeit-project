const prisma = require('../config/prisma');

async function findLatestReward(userId) {
  return prisma.pointEntry.findFirst({
    where: { userId, kind: 'POINT_BOX_REWARD' },
    orderBy: { createdAt: 'desc' },
    select: { createdAt: true },
  });
}

async function openWithUserLock({ userId, cooldownMs, selectReward }) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT id
      FROM users
      WHERE id = ${userId}::uuid
      FOR UPDATE
    `;

    const latestReward = await tx.pointEntry.findFirst({
      where: { userId, kind: 'POINT_BOX_REWARD' },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    const now = new Date();
    const nextEligibleAt = latestReward
      ? new Date(latestReward.createdAt.getTime() + cooldownMs)
      : null;

    if (nextEligibleAt && nextEligibleAt.getTime() > now.getTime()) {
      return { eligible: false, nextEligibleAt };
    }

    const awardedPoints = selectReward();
    const user = await tx.user.update({
      where: { id: userId },
      data: { pointBalance: { increment: awardedPoints } },
      select: { pointBalance: true },
    });
    await tx.pointEntry.create({
      data: {
        userId,
        kind: 'POINT_BOX_REWARD',
        amount: awardedPoints,
        createdAt: now,
      },
    });

    return {
      eligible: true,
      awardedPoints,
      pointBalance: user.pointBalance,
      nextEligibleAt: new Date(now.getTime() + cooldownMs),
    };
  });
}

module.exports = { findLatestReward, openWithUserLock };
