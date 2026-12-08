const prisma = require('../config/prisma');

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

module.exports = { findNotifications };
