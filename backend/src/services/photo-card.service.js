const photoCardRepository = require('../repositories/photo-card.repository');
const photoCardStorage = require('../repositories/photo-card-storage.repository');
const { toPhotoCardDto } = require('../utils/photo-card.mapper');
const logger = require('../utils/logger');
const { ConflictError } = require('../errors/app-error');

const MONTHLY_PHOTO_CARD_LIMIT = 3;
const SEOUL_OFFSET_MS = 9 * 60 * 60 * 1000;

function getSeoulMonthRange(now) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === 'year').value);
  const month = Number(parts.find((part) => part.type === 'month').value);

  return {
    start: new Date(Date.UTC(year, month - 1, 1) - SEOUL_OFFSET_MS),
    end: new Date(Date.UTC(year, month, 1) - SEOUL_OFFSET_MS),
  };
}

function validateMonthlyQuota(createdCardCount) {
  if (createdCardCount >= MONTHLY_PHOTO_CARD_LIMIT) {
    throw new ConflictError(
      '이번 달에 발행할 수 있는 포토카드 종류는 최대 3개입니다.',
      'PHOTO_CARD_MONTHLY_LIMIT_REACHED',
    );
  }
}

async function issue(userId, input) {
  const storedImage = await photoCardStorage.storeImage(
    input.imageBuffer,
    input.imageExtension,
  );

  try {
    const { card, inventory } = await photoCardRepository.createPhotoCardWithInventory({
      userId,
      imageUrl: storedImage.imageUrl,
      getMonthlyRange: getSeoulMonthRange,
      validateMonthlyQuota,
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
