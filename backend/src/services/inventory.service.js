const inventoryRepository = require('../repositories/inventory.repository');
const { toPhotoCardDto } = require('../utils/photo-card.mapper');
const {
  sumRemainingListingQuantity,
} = require('../utils/inventory-quantity');

function toInventoryItemDto(row) {
  const activeListingQuantity = sumRemainingListingQuantity(row.listings);
  const visibleQuantity = row.ownedQuantity - activeListingQuantity;
  const pendingExchangeQuantity = row.exchangeOffers.length;
  const availableQuantity = Math.max(0, visibleQuantity - pendingExchangeQuantity);

  return {
    inventoryId: row.id,
    card: toPhotoCardDto(row.photoCard),
    visibleQuantity,
    pendingExchangeQuantity,
    availableQuantity,
  };
}

async function getMyInventory(userId, { q, grade, genre, sort, page, pageSize }) {
  const { rows, totalItems } = await inventoryRepository.findUserInventories(userId, {
    q,
    grade,
    genre,
    sort,
    page,
    pageSize,
  });

  return {
    items: rows.map(toInventoryItemDto),
    page,
    pageSize,
    totalItems,
  };
}

module.exports = { getMyInventory };
