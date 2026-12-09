import { apiClient } from '@/shared/api/client'

export function getNotifications(
  { page = 1, pageSize = 20 } = {},
  { signal } = {},
) {
  const query = new URLSearchParams({ page, pageSize })

  return apiClient(`/me/notifications?${query}`, { signal })
}
