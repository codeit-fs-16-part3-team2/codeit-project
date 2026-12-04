import { apiClient } from '@/shared/api/client'

export function getInventory(
  { sort = 'newest', page = 1, pageSize = 20 } = {},
  { signal } = {},
) {
  const query = new URLSearchParams({ sort, page, pageSize })

  return apiClient(`/me/inventory?${query}`, { signal })
}
