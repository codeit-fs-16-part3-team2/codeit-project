'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getInventory } from '@/features/gallery/api/inventory'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import { queryKeys } from '@/shared/queryKeys'
import { cancelExchangeOffer, createExchangeOffer, getExchangeOffers, resolveExchangeOffer } from '../api/exchangeOffers'

// 진행 중인 목록 조회가 성공 응답으로 확인한 상태를 덮어쓰지 않게 한다.
async function applyOffer(queryClient, queryKey, offer, isCurrentSession) {
  if (!isCurrentSession()) return false

  await queryClient.cancelQueries({ queryKey, exact: true })
  if (!isCurrentSession()) return false

  queryClient.setQueryData(queryKey, (current) => {
    if (!current) return current

    const existing = current.items.find((item) => item.id === offer.id)
    if (!existing) return { ...current, items: [offer, ...current.items] }
    if (existing.status !== 'PENDING') return current

    return {
      ...current,
      items: current.items.map((item) => item.id === offer.id ? offer : item),
    }
  })
  return true
}

// 이 판매글에서 현재 회원에게 공개된 교환 제안을 조회한다.
export function useExchangeOffers(listingId) {
  return useQuery({
    queryKey: queryKeys.exchangeOffers(listingId),
    // 화면을 떠나면 진행 중인 조회도 취소할 수 있게 신호를 전달한다.
    queryFn: ({ signal }) => getExchangeOffers(listingId, { signal }),
    retry: false,
  })
}

// 검색과 필터가 전체 보유 카드에 적용되도록 갤러리의 모든 페이지를 읽는다.
async function getExchangeInventory({ signal }) {
  const items = []
  const pageSize = 50
  let page = 1

  while (true) {
    const response = await getInventory({ page, pageSize }, { signal })
    items.push(...response.items)
    if (response.items.length === 0 || response.page * response.pageSize >= response.totalItems) return items
    page += 1
  }
}

// 카드 선택창이 열려 있을 때만 교환에 사용할 보유 목록을 불러온다.
export function useExchangeInventory(enabled) {
  return useQuery({
    queryKey: queryKeys.inventory.exchange,
    queryFn: getExchangeInventory,
    enabled,
    retry: false,
  })
}

// 제안 전송과 취소의 결과가 보낸 목록과 보유 수량에 반영되도록 한다.
export function useSentOfferActions(listingId) {
  const queryClient = useQueryClient()
  const offerKey = queryKeys.exchangeOffers(listingId)

  // 대기 제안이 바뀌면 갤러리와 내 판매 목록도 다시 읽는다.
  function refreshSentOffers() {
    void queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.sales.all })
    return queryClient.invalidateQueries({ queryKey: offerKey, exact: true })
  }

  // 새 제안과 취소가 확정되면 먼저 목록에 표시한다.
  async function handleSuccess(offer, { isCurrentSession }) {
    if (await applyOffer(queryClient, offerKey, offer, isCurrentSession) && isCurrentSession()) {
      void refreshSentOffers()
    }
  }

  // 서버 상태가 달라졌거나 응답을 받지 못했으면 관련 화면의 데이터를 확인한다.
  function handleError(error, { isCurrentSession }) {
    if (!isCurrentSession()) return

    if (error.code === 'INSUFFICIENT_AVAILABLE_QUANTITY') {
      return queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
    }

    const alreadyResolved = error.code === 'EXCHANGE_ALREADY_RESOLVED'
    const listingChanged = error.code === 'LISTING_UNAVAILABLE' || error.code === 'LISTING_NOT_FOUND'
    if (alreadyResolved || listingChanged) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.listings.detail(listingId), exact: true })
      void queryClient.invalidateQueries({ queryKey: queryKeys.listings.lists })
      if (alreadyResolved) void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
      void refreshSentOffers()
      return
    }

    if (isMutationOutcomeUnknown(error)) return refreshSentOffers()
  }

  const propose = useMutation({
    // 확인한 보유 카드 ID로 교환을 제안한다.
    mutationFn: ({ input, isCurrentSession }) => createExchangeOffer(listingId, input, isCurrentSession),
    onSuccess: handleSuccess,
    onError: handleError,
    retry: false,
  })
  const cancel = useMutation({
    // 선택한 대기 제안의 ID로 취소를 요청한다.
    mutationFn: ({ offerId, isCurrentSession }) => cancelExchangeOffer(offerId, isCurrentSession),
    onSuccess: handleSuccess,
    onError: handleError,
    retry: false,
  })

  return { propose, cancel }
}

// 받은 제안을 처리하고, 승인과 거절에 따라 바뀌는 데이터를 다시 조회한다.
export function useReceivedOfferAction(listingId) {
  const queryClient = useQueryClient()
  const offerKey = queryKeys.exchangeOffers(listingId)
  const detailKey = queryKeys.listings.detail(listingId)

  // 승인으로 바뀔 수 있는 판매 상세, 목록, 보유 수량을 다시 읽는다.
  function refreshSale() {
    void queryClient.invalidateQueries({ queryKey: queryKeys.listings.lists })
    void queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.sales.all })
    return queryClient.invalidateQueries({ queryKey: detailKey, exact: true })
  }

  // 응답으로 확인한 제안 한 건을 먼저 반영하고 최신 목록은 백그라운드에서 읽는다.
  async function handleSuccess(offer, { isCurrentSession }) {
    if (!await applyOffer(queryClient, offerKey, offer, isCurrentSession) || !isCurrentSession()) return

    void queryClient.invalidateQueries({ queryKey: offerKey, exact: true })
    if (offer.status !== 'APPROVED') return

    void refreshSale()
    // 마지막 한 장이었다면 서버가 이미 품절 알림을 저장했으므로 상세 조회 결과를 기다리지 않는다.
    void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
  }

  // 다른 화면에서 먼저 처리했거나 서버 응답이 끊겼으면 현재 제안 상태를 다시 확인한다.
  function handleError(error, { action, isCurrentSession }) {
    if (!isCurrentSession() || error.code === 'AUTH_REQUIRED') return

    if (error.code === 'EXCHANGE_ALREADY_RESOLVED' || error.code === 'LISTING_UNAVAILABLE') {
      void queryClient.invalidateQueries({ queryKey: offerKey, exact: true })
      void refreshSale()
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
      return
    }

    if (error.code === 'EXCHANGE_OFFER_NOT_FOUND') {
      void queryClient.invalidateQueries({ queryKey: offerKey, exact: true })
      return
    }

    if (!isMutationOutcomeUnknown(error)) return

    void queryClient.invalidateQueries({ queryKey: offerKey, exact: true })
    if (action === 'approve') {
      void refreshSale()
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
    }
  }

  return useMutation({
    // 확인창에서 고른 승인 또는 거절을 서버에 보낸다.
    mutationFn: ({ offerId, action, isCurrentSession }) => resolveExchangeOffer(offerId, action, isCurrentSession),
    onSuccess: handleSuccess,
    onError: handleError,
    retry: false,
  })
}
