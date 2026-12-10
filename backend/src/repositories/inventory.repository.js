const { Prisma } = require('@prisma/client');
const prisma = require('../config/prisma');

async function findUserInventories(userId, { q, grade, genre, sort, page, pageSize }) {
  const conditions = [
    Prisma.sql`inventory.user_id = ${userId}::uuid`,
    Prisma.sql`inventory.owned_quantity > 0`,
  ];

  if (q !== undefined) {
    conditions.push(
      Prisma.sql`POSITION(LOWER(${q}) IN LOWER(photo_card.name)) > 0`,
    );
  }
  if (grade !== undefined) {
    conditions.push(Prisma.sql`photo_card.grade = ${grade}`);
  }
  if (genre !== undefined) {
    conditions.push(Prisma.sql`photo_card.genre = ${genre}`);
  }

  const orderDirection = sort === 'oldest' ? Prisma.sql`ASC` : Prisma.sql`DESC`;
  const offset = BigInt(page - 1) * BigInt(pageSize);
  const pageRecords = await prisma.$queryRaw`
    WITH visible_inventories AS (
      SELECT
        inventory.id,
        inventory.last_acquired_at,
        inventory.owned_quantity,
        COALESCE(active_listings.quantity, 0)::int AS active_listing_quantity,
        photo_card.id AS card_id,
        photo_card.name AS card_name,
        photo_card.minimum_price AS card_minimum_price,
        photo_card.grade AS card_grade,
        photo_card.issued_quantity AS card_issued_quantity,
        photo_card.genre AS card_genre,
        photo_card.description AS card_description,
        photo_card.image_url AS card_image_url
      FROM inventories AS inventory
      JOIN photo_cards AS photo_card ON photo_card.id = inventory.photo_card_id
      LEFT JOIN LATERAL (
        SELECT SUM(listing.remaining_quantity) AS quantity
        FROM listings AS listing
        WHERE listing.inventory_id = inventory.id
          AND listing.canceled_at IS NULL
          AND listing.remaining_quantity > 0
      ) AS active_listings ON TRUE
      WHERE ${Prisma.join(conditions, ' AND ')}
        AND inventory.owned_quantity - COALESCE(active_listings.quantity, 0) > 0
    ),
    page_inventories AS (
      SELECT *
      FROM visible_inventories
      ORDER BY last_acquired_at ${orderDirection}, id ASC
      OFFSET ${offset}
      LIMIT ${pageSize}
    ),
    totals AS (
      SELECT COUNT(*)::int AS total_items FROM visible_inventories
    )
    SELECT
      totals.total_items,
      page_inventories.id::text AS inventory_id,
      page_inventories.owned_quantity,
      page_inventories.active_listing_quantity,
      page_inventories.card_id::text AS card_id,
      page_inventories.card_name,
      page_inventories.card_minimum_price,
      page_inventories.card_grade,
      page_inventories.card_issued_quantity,
      page_inventories.card_genre,
      page_inventories.card_description,
      page_inventories.card_image_url,
      COALESCE(pending_exchanges.count, 0)::int AS pending_exchange_quantity
    FROM totals
    LEFT JOIN page_inventories ON TRUE
    LEFT JOIN LATERAL (
      SELECT COUNT(*)::int AS count
      FROM exchange_offers AS exchange_offer
      WHERE page_inventories.id IS NOT NULL
        AND exchange_offer.offered_inventory_id = page_inventories.id
        AND exchange_offer.status = 'PENDING'
    ) AS pending_exchanges ON TRUE
    ORDER BY page_inventories.last_acquired_at ${orderDirection}, page_inventories.id ASC
  `;

  const totalItems = pageRecords[0].total_items;
  const rows = pageRecords
    .filter((record) => record.inventory_id !== null)
    .map((record) => ({
      id: record.inventory_id,
      ownedQuantity: record.owned_quantity,
      activeListingQuantity: record.active_listing_quantity,
      pendingExchangeQuantity: record.pending_exchange_quantity,
      photoCard: {
        id: record.card_id,
        name: record.card_name,
        minimumPrice: record.card_minimum_price,
        grade: record.card_grade,
        issuedQuantity: record.card_issued_quantity,
        genre: record.card_genre,
        description: record.card_description,
        imageUrl: record.card_image_url,
      },
    }));

  return { rows, totalItems };
}

module.exports = { findUserInventories };
