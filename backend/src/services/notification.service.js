const notificationRepository = require('../repositories/notification.repository');

function toNotificationDto(notification) {
  return {
    id: notification.id,
    listingId: notification.listingId,
    type: notification.kind,
    message: notification.message,
    createdAt: notification.createdAt.toISOString(),
    readAt: notification.readAt ? notification.readAt.toISOString() : null,
  };
}

async function getMyNotifications(userId, { page, pageSize }) {
  const { rows, totalItems, unreadCount } =
    await notificationRepository.findNotifications(userId, { page, pageSize });

  return {
    items: rows.map(toNotificationDto),
    page,
    pageSize,
    totalItems,
    unreadCount,
  };
}

module.exports = { getMyNotifications };
