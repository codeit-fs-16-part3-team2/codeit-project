const notificationRepository = require('../repositories/notification.repository');
const { NotFoundError } = require('../errors/app-error');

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

async function markNotificationRead(userId, notificationId) {
  const notification =
    await notificationRepository.markNotificationRead(userId, notificationId);

  if (!notification) {
    throw new NotFoundError(
      '알림을 찾을 수 없거나 현재 회원의 알림이 아닙니다.',
      'NOTIFICATION_NOT_FOUND',
    );
  }

  return toNotificationDto(notification);
}

module.exports = { getMyNotifications, markNotificationRead };
