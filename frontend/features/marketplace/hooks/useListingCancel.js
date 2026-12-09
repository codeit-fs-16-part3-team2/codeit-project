'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import { queryKeys } from '@/shared/queryKeys'
import { cancelListing } from '../api/listings'

// 판매 취소 요청을 보내고, 취소에 영향을 받은 조회 결과를 갱신한다.
export function useListingCancel(listingId) {
  const queryClient = useQueryClient()
  const detailKey = queryKeys.listings.detail(listingId)

  // 판매 상태와 함께 바뀔 수 있는 목록, 보유 수량, 교환 제안을 다시 읽는다.
  function refreshCanceledListing() {
    void queryClient.invalidateQueries({ queryKey: queryKeys.listings.lists })
    void queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.sales.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.exchangeOffers(listingId), exact: true })

    return queryClient.invalidateQueries({ queryKey: detailKey, exact: true })
  }

  return useMutation({
    // 현재 세션인지 확인하는 함수를 전달해 이전 요청의 인증 오류가 새 로그인에 영향을 주지 않게 한다.
    mutationFn: ({ isCurrentSession }) => cancelListing(listingId, isCurrentSession),
    retry: false,
    // 서버가 반환한 취소 상태를 상세에 표시하고 관련 조회는 백그라운드에서 갱신한다.
    onSuccess: async (canceledListing, { isCurrentSession }) => {
      if (!isCurrentSession()) return

      // 취소 전에 시작한 상세 응답이 최신 상태를 덮어쓰지 않도록 조회를 중단한다.
      await queryClient.cancelQueries({ queryKey: detailKey, exact: true })
      if (!isCurrentSession()) return

      queryClient.setQueryData(detailKey, canceledListing)
      void refreshCanceledListing()
    },
    // 오류로 취소 여부를 알 수 없으면 관련 조회를 갱신해 실제 상태를 확인한다.
    onError: (error, { isCurrentSession }) => {
      if (!isCurrentSession() || !isMutationOutcomeUnknown(error)) return

      return refreshCanceledListing()
    },
  })
}
