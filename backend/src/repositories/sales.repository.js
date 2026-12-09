const { Prisma } = require('@prisma/client');
const prisma = require('../config/prisma');

function addCardFilters(conditions, { q, grade, genre }) {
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
}

async function findMySales(userId, {
  q,
  grade,
  genre,
  method,
  soldOut,
  canceled,
  page,
  pageSize,
}) {
  const saleConditions = [Prisma.sql`inventory.user_id = ${userId}::uuid`];
  const exchangeConditions = [
    Prisma.sql`offered_inventory.user_id = ${userId}::uuid`,
    Prisma.sql`exchange_offer.status = 'PENDING'`,
  ];

  addCardFilters(saleConditions, { q, grade, genre });
  addCardFilters(exchangeConditions, { q, grade, genre });

  if (canceled) {
    saleConditions.push(Prisma.sql`listing.canceled_at IS NOT NULL`);
  } else {
    saleConditions.push(Prisma.sql`listing.canceled_at IS NULL`);
  }

  if (soldOut !== undefined) {
    saleConditions.push(Prisma.sql`listing.canceled_at IS NULL`);
    saleConditions.push(
      soldOut
        ? Prisma.sql`listing.remaining_quantity = 0`
        : Prisma.sql`listing.remaining_quantity > 0`,
    );
  }

  const excludeSaleRecords =
    method === 'EXCHANGE' || (canceled && method !== 'SALE');
  if (excludeSaleRecords) {
    saleConditions.push(Prisma.sql`FALSE`);
  }

  const excludeExchangeRecords =
    method === 'SALE' || canceled || soldOut === true;
  if (excludeExchangeRecords) {
    exchangeConditions.push(Prisma.sql`FALSE`);
  }

  const offset = BigInt(page - 1) * BigInt(pageSize);
  const records = await prisma.$queryRaw`
    WITH filtered_items AS (
      SELECT
        'SALE'::text AS method,
        CASE
          WHEN listing.canceled_at IS NOT NULL THEN 'CANCELED'
          WHEN listing.remaining_quantity = 0 THEN 'SOLD_OUT'
          ELSE 'ACTIVE'
        END::text AS status,
        listing.id::text AS listing_id,
        NULL::text AS offer_id,
        photo_card.id::text AS card_id,
        photo_card.name AS card_name,
        photo_card.minimum_price AS card_minimum_price,
        photo_card.grade AS card_grade,
        photo_card.issued_quantity AS card_issued_quantity,
        photo_card.genre AS card_genre,
        photo_card.description AS card_description,
        photo_card.image_url AS card_image_url,
        listing.remaining_quantity AS quantity,
        listing.canceled_at AS canceled_at,
        listing.created_at AS created_at,
        listing.id::text AS entry_id
      FROM listings AS listing
      JOIN inventories AS inventory ON inventory.id = listing.inventory_id
      JOIN photo_cards AS photo_card ON photo_card.id = inventory.photo_card_id
      WHERE ${Prisma.join(saleConditions, ' AND ')}

      UNION ALL

      SELECT
        'EXCHANGE'::text AS method,
        'PENDING'::text AS status,
        listing.id::text AS listing_id,
        exchange_offer.id::text AS offer_id,
        photo_card.id::text AS card_id,
        photo_card.name AS card_name,
        photo_card.minimum_price AS card_minimum_price,
        photo_card.grade AS card_grade,
        photo_card.issued_quantity AS card_issued_quantity,
        photo_card.genre AS card_genre,
        photo_card.description AS card_description,
        photo_card.image_url AS card_image_url,
        1::int AS quantity,
        NULL::timestamptz AS canceled_at,
        exchange_offer.created_at AS created_at,
        exchange_offer.id::text AS entry_id
      FROM exchange_offers AS exchange_offer
      JOIN listings AS listing ON listing.id = exchange_offer.listing_id
      JOIN inventories AS offered_inventory
        ON offered_inventory.id = exchange_offer.offered_inventory_id
      JOIN photo_cards AS photo_card ON photo_card.id = offered_inventory.photo_card_id
      WHERE ${Prisma.join(exchangeConditions, ' AND ')}
    ),
    page_items AS (
      SELECT *
      FROM filtered_items
      ORDER BY created_at DESC, entry_id DESC, method DESC
      OFFSET ${offset}
      LIMIT ${pageSize}
    ),
    totals AS (
      SELECT COUNT(*)::int AS total_items
      FROM filtered_items
    )
    SELECT totals.total_items, page_items.*
    FROM totals
    LEFT JOIN page_items ON TRUE
    ORDER BY page_items.created_at DESC, page_items.entry_id DESC, page_items.method DESC
  `;

  return {
    rows: records.filter((record) => record.method !== null),
    totalItems: records[0].total_items,
  };
}

module.exports = { findMySales };
