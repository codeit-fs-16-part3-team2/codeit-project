import { apiClient } from '@/shared/api/client'

export function getListings(
  { q = '', filterBy, filterValue, sort = 'newest', limit = 20, cursor = null } = {},
  { signal } = {},
) {
  const query = new URLSearchParams({ sort, limit })

  if (q) {
    query.set('q', q)
  }

  if (filterBy && filterValue !== undefined && filterValue !== null) {
    query.set('filterBy', filterBy)
    query.set('filterValue', filterValue)
  }

  if (cursor) {
    query.set('cursor', cursor)
  }

  return apiClient(`/listings?${query}`, { signal })
}

// 판매글 ID로 가격, 재고 등 판매 상세를 조회한다.
export function getListing(listingId, { signal } = {}) {
  return apiClient(`/listings/${encodeURIComponent(listingId)}`, { signal })
}

// 판매 수량과 가격을 서버에 보내고 생성된 판매 상세를 받는다.
export function createListing(input, isCurrentSession) {
  return apiClient('/listings', {
    method: 'POST',
    body: input,
    isCurrentSession,
  })
}

// 구매할 수량과 확인한 장당 가격을 서버에 보내고 구매 영수증을 받는다.
export function purchaseListing(listingId, { quantity, expectedUnitPrice }, isCurrentSession) {
  return apiClient(`/listings/${encodeURIComponent(listingId)}/purchases`, {
    method: 'POST',
    body: { quantity, expectedUnitPrice },
    isCurrentSession,
  })
}
