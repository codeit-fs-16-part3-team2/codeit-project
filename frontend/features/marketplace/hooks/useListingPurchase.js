'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/queryKeys'
import { getListing, purchaseListing } from '../api/listings'

// 최신 판매 정보를 다시 확인해야 하는 오류 코드다.
export const listingConflictCodes = ['PRICE_CHANGED', 'INSUFFICIENT_STOCK', 'LISTING_UNAVAILABLE']

// 판매 상세를 조회한다. 판매글을 찾을 수 없으면 목록도 갱신 대상으로 표시한다.
export function useListingDetail(listingId) {
  const queryClient = useQueryClient()

  return useQuery({
    queryKey: queryKeys.listings.detail(listingId),
    // 조회가 취소되면 해당 응답으로 목록을 갱신하지 않는다.
    queryFn: async ({ signal }) => {
      try {
        return await getListing(listingId, { signal })
      } catch (error) {
        if (!signal.aborted && error.code === 'LISTING_NOT_FOUND') {
          void queryClient.invalidateQueries({ queryKey: queryKeys.listings.lists })
        }
        throw error
      }
    },
    retry: false,
  })
}

// 구매 요청을 자동 재시도 없이 보내고, 결과에 따라 관련 화면의 데이터를 갱신한다.
export function useListingPurchase(listingId) {
  const queryClient = useQueryClient()
  const detailKey = queryKeys.listings.detail(listingId)

  // 판매가 종료되면 보낸 대기 제안과 내 판매 내역을 다시 조회한다.
  function refreshClosedListingOffers() {
    void queryClient.invalidateQueries({ queryKey: queryKeys.exchangeOffers(listingId), exact: true })
    void queryClient.invalidateQueries({ queryKey: queryKeys.sales.all })
  }

  return useMutation({
    // 구매 요청에 세션 확인 함수를 전달해 이전 세션의 오류가 현재 로그인에 영향을 주지 않게 한다.
    mutationFn: ({ input, isCurrentSession }) => purchaseListing(listingId, input, isCurrentSession),
    retry: false,
    // 영수증으로 확인한 판매 잔여 수량을 먼저 반영하고 관련 조회를 갱신한다.
    onSuccess: async (receipt, { isCurrentSession }) => {
      if (!isCurrentSession()) return

      await queryClient.cancelQueries({ queryKey: detailKey, exact: true })
      if (!isCurrentSession()) return

      const { listingRemainingQuantity } = receipt
      queryClient.setQueryData(detailKey, (current) => {
        // 이미 취소됐거나 더 적은 잔여 수량을 읽었다면 해당 상태를 유지한다.
        if (current?.status !== 'ACTIVE' || current.remainingQuantity <= listingRemainingQuantity) return current

        return {
          ...current,
          status: listingRemainingQuantity === 0 ? 'SOLD_OUT' : current.status,
          remainingQuantity: listingRemainingQuantity,
        }
      })
      void queryClient.invalidateQueries({ queryKey: detailKey, exact: true })
      void queryClient.invalidateQueries({ queryKey: queryKeys.listings.lists })
      void queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
      // 품절되면 구매자가 보낸 대기 제안과 내 판매 내역도 달라진다.
      if (listingRemainingQuantity === 0) {
        refreshClosedListingOffers()
      }
      if (receipt.totalPrice > 0) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.me, exact: true })
      }
    },
    // 판매 조건이 바뀌었거나 잔액이 부족하면 해당 정보를 다시 조회할 수 있게 한다.
    onError: (error, { isCurrentSession }) => {
      if (!isCurrentSession()) return

      if (listingConflictCodes.includes(error.code) || error.code === 'LISTING_NOT_FOUND') {
        void queryClient.invalidateQueries({ queryKey: detailKey, exact: true })
        void queryClient.invalidateQueries({ queryKey: queryKeys.listings.lists })
      }

      // 다른 구매자가 품절시켰거나 판매가 취소되면 대기 카드의 거래 가능 수량도 바뀐다.
      if (error.code === 'LISTING_UNAVAILABLE') {
        refreshClosedListingOffers()
        void queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
      }

      if (error.code === 'INSUFFICIENT_POINTS') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.me, exact: true })
      }
    },
  })
}
