const prisma = require('../config/prisma');

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function findNotifications(userId, { page, pageSize }) {
  const [rows, totalItems, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { recipientId: userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.notification.count({
      where: { recipientId: userId },
    }),
    prisma.notification.count({
      where: { recipientId: userId, readAt: null },
    }),
  ]);

  return { rows, totalItems, unreadCount };
}

async function markNotificationRead(userId, notificationId) {
  if (!uuidPattern.test(notificationId)) {
    return null;
  }

  const updatedRows = await prisma.$queryRaw`
    UPDATE notifications
    SET read_at = ${new Date()}
    WHERE id = ${notificationId}::uuid
      AND recipient_id = ${userId}::uuid
      AND read_at IS NULL
    RETURNING
      id::text AS id,
      listing_id::text AS "listingId",
      kind::text AS kind,
      message,
      created_at AS "createdAt",
      read_at AS "readAt"
  `;

  if (updatedRows.length > 0) {
    return updatedRows[0];
  }

  return prisma.notification.findFirst({
    where: {
      id: notificationId,
      recipientId: userId,
    },
  });
}

module.exports = { findNotifications, markNotificationRead };
