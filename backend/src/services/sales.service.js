const salesRepository = require('../repositories/sales.repository');
const { toPhotoCardDto } = require('../utils/photo-card.mapper');

function toMySaleItemDto(row) {
  return {
    method: row.method,
    status: row.status,
    listingId: row.listing_id,
    offerId: row.offer_id,
    card: toPhotoCardDto({
      id: row.card_id,
      name: row.card_name,
      minimumPrice: row.card_minimum_price,
      grade: row.card_grade,
      issuedQuantity: row.card_issued_quantity,
      genre: row.card_genre,
      description: row.card_description,
      imageUrl: row.card_image_url,
    }),
    quantity: row.quantity,
    canceledAt: row.canceled_at ? row.canceled_at.toISOString() : null,
  };
}

async function listMySales(userId, query) {
  const { rows, totalItems } = await salesRepository.findMySales(userId, query);

  return {
    items: rows.map(toMySaleItemDto),
    page: query.page,
    pageSize: query.pageSize,
    totalItems,
  };
}

module.exports = { listMySales };
