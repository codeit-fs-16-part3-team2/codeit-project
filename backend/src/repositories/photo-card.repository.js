const prisma = require('../config/prisma');

async function createPhotoCardWithInventory({
  userId,
  imageUrl,
  getMonthlyRange,
  validateMonthlyQuota,
  name,
  minimumPrice,
  grade,
  issuedQuantity,
  genre,
  description,
}) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT id
      FROM users
      WHERE id = ${userId}::uuid
      FOR UPDATE
    `;

    const createdAt = new Date();
    const { start, end } = getMonthlyRange(createdAt);
    const createdCardCount = await tx.photoCard.count({
      where: {
        createdByUserId: userId,
        createdAt: { gte: start, lt: end },
      },
    });
    validateMonthlyQuota(createdCardCount);

    const card = await tx.photoCard.create({
      data: {
        createdByUserId: userId,
        name,
        minimumPrice,
        grade,
        genre,
        description,
        imageUrl,
        issuedQuantity,
        createdAt,
      },
    });
    const inventory = await tx.inventory.create({
      data: {
        userId,
        photoCardId: card.id,
        ownedQuantity: issuedQuantity,
        lastAcquiredAt: createdAt,
      },
    });

    return { card, inventory };
  });
}

module.exports = { createPhotoCardWithInventory };
