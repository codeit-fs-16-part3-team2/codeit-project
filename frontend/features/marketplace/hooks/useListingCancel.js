'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/queryKeys'
import { cancelListing } from '../api/listings'

// 판매 취소 요청을 보내고, 취소에 영향을 받은 조회 결과를 갱신한다.
export function useListingCancel(listingId) {
  const queryClient = useQueryClient()

  return useMutation({
    // 현재 세션인지 확인하는 함수를 전달해 이전 요청의 인증 오류가 새 로그인에 영향을 주지 않게 한다.
    mutationFn: ({ isCurrentSession }) => cancelListing(listingId, isCurrentSession),
    retry: false,
    // 상세에서 취소 상태를 다시 읽고, 목록·갤러리·교환 제안도 갱신 대상으로 표시한다.
    onSuccess: (_canceledListing, { isCurrentSession }) => {
      if (!isCurrentSession()) return

      void queryClient.invalidateQueries({ queryKey: queryKeys.listings.lists })
      void queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.sales.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.exchangeOffers(listingId), exact: true })

      return queryClient.invalidateQueries({ queryKey: queryKeys.listings.detail(listingId), exact: true })
    },
  })
}
