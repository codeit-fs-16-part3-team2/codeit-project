import { apiClient } from '@/shared/api/client'

// 현재 회원이 이 판매글에서 볼 수 있는 교환 제안을 조회한다.
export function getExchangeOffers(listingId, { signal } = {}) {
  return apiClient(`/listings/${encodeURIComponent(listingId)}/exchange-offers`, { signal })
}

// 선택한 보유 카드 한 장을 교환으로 제안한다.
export function createExchangeOffer(listingId, { offeredInventoryId }, isCurrentSession) {
  return apiClient(`/listings/${encodeURIComponent(listingId)}/exchange-offers`, {
    method: 'POST',
    body: { offeredInventoryId },
    isCurrentSession,
  })
}

// 제안자가 보낸 대기 제안을 취소한다.
export function cancelExchangeOffer(offerId, isCurrentSession) {
  return apiClient(`/exchange-offers/${encodeURIComponent(offerId)}/cancel`, {
    method: 'POST',
    isCurrentSession,
  })
}

// 판매자가 확인한 대기 제안을 승인하거나 거절한다.
export function resolveExchangeOffer(offerId, action, isCurrentSession) {
  return apiClient(`/exchange-offers/${encodeURIComponent(offerId)}/${encodeURIComponent(action)}`, {
    method: 'POST',
    isCurrentSession,
  })
}
