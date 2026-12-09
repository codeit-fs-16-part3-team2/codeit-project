const { randomInt } = require('node:crypto');
const pointBoxRepository = require('../repositories/point-box.repository');
const { ConflictError } = require('../errors/app-error');

const COOLDOWN_MS = 60 * 60 * 1000;

function selectReward() {
  const roll = randomInt(100);
  if (roll < 40) return 1;
  if (roll < 65) return 2;
  if (roll < 83) return 3;
  if (roll < 95) return 4;
  return 5;
}

async function getStatus(userId) {
  const latestReward = await pointBoxRepository.findLatestReward(userId);
  const now = Date.now();
  const nextEligibleAt = latestReward
    ? new Date(latestReward.createdAt.getTime() + COOLDOWN_MS)
    : null;
  const eligible = !nextEligibleAt || nextEligibleAt.getTime() <= now;

  return {
    eligible,
    nextEligibleAt: eligible ? null : nextEligibleAt.toISOString(),
  };
}

async function open(userId) {
  const openOutcome = await pointBoxRepository.openWithUserLock({
    userId,
    cooldownMs: COOLDOWN_MS,
    selectReward,
  });

  if (!openOutcome.eligible) {
    throw new ConflictError(
      '랜덤 상자는 마지막 개봉 후 한 시간이 지나야 다시 열 수 있습니다.',
      'POINT_BOX_COOLDOWN',
    );
  }

  return {
    awardedPoints: openOutcome.awardedPoints,
    pointBalance: openOutcome.pointBalance,
    nextEligibleAt: openOutcome.nextEligibleAt.toISOString(),
  };
}

module.exports = { getStatus, open };
