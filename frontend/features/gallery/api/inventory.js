import { apiClient } from '@/shared/api/client'

export function getInventory(
  { q = '', sort = 'newest', page = 1, pageSize = 20 } = {},
  { signal } = {},
) {
  const query = new URLSearchParams({ sort, page, pageSize })

  if (q) {
    query.set('q', q)
  }

  return apiClient(`/me/inventory?${query}`, { signal })
}
