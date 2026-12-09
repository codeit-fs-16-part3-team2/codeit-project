import { apiClient } from '@/shared/api/client'

// 내 판매 등록과 내가 보낸 교환 제안 목록을 조회한다.
export function getSales(
  { q, grade, genre, method, soldOut, canceled, page = 1, pageSize = 20 } = {},
  { signal } = {},
) {
  const query = new URLSearchParams({ page, pageSize })

  // 고르지 않은 필터는 아예 보내지 않는다.
  if (q) query.set('q', q)
  if (grade) query.set('grade', grade)
  if (genre) query.set('genre', genre)
  if (method) query.set('method', method)
  if (soldOut !== undefined) query.set('soldOut', soldOut)
  if (canceled) query.set('canceled', canceled)

  return apiClient(`/me/sales?${query}`, { signal })
}
