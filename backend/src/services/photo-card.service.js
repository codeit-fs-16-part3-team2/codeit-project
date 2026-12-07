const photoCardRepository = require('../repositories/photo-card.repository');
const photoCardStorage = require('../utils/photo-card-storage');
const { toPhotoCardDto } = require('../utils/photo-card.mapper');
const logger = require('../utils/logger');

async function issue(userId, input) {
  const storedImage = await photoCardStorage.storeImage(
    input.imageBuffer,
    input.imageExtension,
  );

  try {
    const { card, inventory } = await photoCardRepository.createPhotoCardWithInventory({
      userId,
      imageUrl: storedImage.imageUrl,
      name: input.name,
      minimumPrice: input.minimumPrice,
      grade: input.grade,
      issuedQuantity: input.issuedQuantity,
      genre: input.genre,
      description: input.description,
    });
    const cardDto = toPhotoCardDto(card);

    return {
      card: cardDto,
      inventory: {
        inventoryId: inventory.id,
        card: cardDto,
        visibleQuantity: inventory.ownedQuantity,
        pendingExchangeQuantity: 0,
        availableQuantity: inventory.ownedQuantity,
      },
    };
  } catch (error) {
    try {
      await photoCardStorage.removeImage(storedImage.filePath);
    } catch (cleanupError) {
      logger.error('photo_card_upload_cleanup_failed', {
        imageFile: storedImage.fileName,
        cause: cleanupError.message,
        stack: cleanupError.stack,
      });
    }
    throw error;
  }
}

module.exports = { issue };
