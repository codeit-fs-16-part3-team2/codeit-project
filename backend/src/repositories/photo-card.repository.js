const prisma = require('../config/prisma');

async function createPhotoCardWithInventory({
  userId,
  imageUrl,
  name,
  minimumPrice,
  grade,
  issuedQuantity,
  genre,
  description,
}) {
  return prisma.$transaction(async (tx) => {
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
      },
    });
    const inventory = await tx.inventory.create({
      data: {
        userId,
        photoCardId: card.id,
        ownedQuantity: issuedQuantity,
        lastAcquiredAt: new Date(),
      },
    });

    return { card, inventory };
  });
}

module.exports = { createPhotoCardWithInventory };
