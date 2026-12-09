import { apiClient } from '@/shared/api/client'

export function getNotifications(
  { page = 1, pageSize = 20 } = {},
  { signal, isCurrentSession } = {},
) {
  const query = new URLSearchParams({ page, pageSize })

  return apiClient(`/me/notifications?${query}`, { signal, isCurrentSession })
}

export function markNotificationAsRead(notificationId, isCurrentSession) {
  return apiClient(`/me/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: 'PATCH',
    isCurrentSession,
  })
}
