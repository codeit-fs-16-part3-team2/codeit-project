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
      SELECT inventory.id, inventory.last_acquired_at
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
      SELECT id
      FROM visible_inventories
      ORDER BY last_acquired_at ${orderDirection}, id ASC
      OFFSET ${offset}
      LIMIT ${pageSize}
    )
    SELECT page_inventories.id AS inventory_id, totals.total_items
    FROM (SELECT COUNT(*)::int AS total_items FROM visible_inventories) AS totals
    LEFT JOIN page_inventories ON TRUE
  `;
  const totalItems = pageRecords[0].total_items;
  const inventoryIds = pageRecords
    .map((record) => record.inventory_id)
    .filter((inventoryId) => inventoryId !== null);
  if (inventoryIds.length === 0) {
    return { rows: [], totalItems };
  }

  const inventoryRows = await prisma.inventory.findMany({
    where: {
      id: { in: inventoryIds },
    },
    include: {
      photoCard: true,
      listings: {
        where: {
          canceledAt: null,
          remainingQuantity: { gt: 0 },
        },
        select: {
          remainingQuantity: true,
        },
      },
      exchangeOffers: {
        where: {
          status: 'PENDING',
        },
        select: {
          id: true,
        },
      },
    },
    orderBy: [
      { lastAcquiredAt: sort === 'oldest' ? 'asc' : 'desc' },
      { id: 'asc' },
    ],
  });

  return { rows: inventoryRows, totalItems };
}

module.exports = { findUserInventories };
