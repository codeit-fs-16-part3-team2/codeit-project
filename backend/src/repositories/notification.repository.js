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

  return prisma.$transaction(async (tx) => {
    const notification = await tx.notification.findFirst({
      where: {
        id: notificationId,
        recipientId: userId,
      },
    });

    if (!notification) {
      return null;
    }

    if (!notification.readAt) {
      await tx.notification.updateMany({
        where: {
          id: notificationId,
          recipientId: userId,
          readAt: null,
        },
        data: { readAt: new Date() },
      });
    }

    return tx.notification.findFirst({
      where: {
        id: notificationId,
        recipientId: userId,
      },
    });
  });
}

module.exports = { findNotifications, markNotificationRead };
