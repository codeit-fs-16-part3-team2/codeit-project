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

// 변경한 가격과 교환 희망 조건을 보내고, 수정된 판매 상세를 받는다.
export function updateListing(listingId, changes, isCurrentSession) {
  return apiClient(`/listings/${encodeURIComponent(listingId)}`, {
    method: 'PATCH',
    body: changes,
    isCurrentSession,
  })
}

// 판매 취소를 요청하고 취소 상태가 반영된 판매 상세를 받는다.
export function cancelListing(listingId, isCurrentSession) {
  return apiClient(`/listings/${encodeURIComponent(listingId)}/cancel`, {
    method: 'POST',
    isCurrentSession,
  })
}
