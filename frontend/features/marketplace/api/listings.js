import { apiClient } from '@/shared/api/client'

export function getListings({ sort = 'newest', limit = 20 } = {}, { signal } = {}) {
  const query = new URLSearchParams({ sort, limit })

  return apiClient(`/listings?${query}`, { signal })
}
