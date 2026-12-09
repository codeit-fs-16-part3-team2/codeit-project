import { apiClient } from '@/shared/api/client'

export function getInventory(
  { q = '', grade, genre, sort = 'newest', page = 1, pageSize = 20 } = {},
  { signal } = {},
) {
  const query = new URLSearchParams({ sort, page, pageSize })

  if (q) {
    query.set('q', q)
  }

  if (grade) {
    query.set('grade', grade)
  }

  if (genre) {
    query.set('genre', genre)
  }

  return apiClient(`/me/inventory?${query}`, { signal })
}
