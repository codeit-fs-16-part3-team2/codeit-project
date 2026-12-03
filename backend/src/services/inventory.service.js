const inventoryRepository = require('../repositories/inventory.repository');
const { toPhotoCardDto } = require('../utils/photo-card.mapper');

function toInventoryItemDto(row) {
  const activeListingQuantity = row.listings.reduce(
    (sum, listing) => sum + listing.remainingQuantity,
    0,
  );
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

async function getMyInventory(userId, { page, pageSize }) {
  const rows = await inventoryRepository.findUserInventories(userId);
  const visibleItems = rows
    .map(toInventoryItemDto)
    .filter((item) => item.visibleQuantity > 0);

  const startIndex = (page - 1) * pageSize;
  const items = visibleItems.slice(startIndex, startIndex + pageSize);

  return {
    items,
    page,
    pageSize,
    totalItems: visibleItems.length,
  };
}

module.exports = { getMyInventory };
