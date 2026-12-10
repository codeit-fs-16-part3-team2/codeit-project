'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import { queryKeys } from '@/shared/queryKeys'
import { createListing } from '../api/listings'

// 판매 등록을 요청하고 서버에서 바뀐 판매 목록과 보유 카드 캐시를 다시 조회한다.
export function useCreateListing() {
  const queryClient = useQueryClient()

  return useMutation({
    // 요청을 시작한 회원 세션을 API 클라이언트에도 전달한다.
    mutationFn: ({ input, isCurrentSession }) => createListing(input, isCurrentSession),
    retry: false,
    // 서버가 등록을 확인한 뒤 목록을 갱신하고 새 판매 상세 응답을 저장한다.
    onSuccess: (listing, { isCurrentSession }) => {
      if (!isCurrentSession()) return

      queryClient.setQueryData(queryKeys.listings.detail(listing.id), listing)
      void queryClient.invalidateQueries({ queryKey: queryKeys.listings.lists })
      void queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.sales.all })
    },
    // 등록 결과를 알 수 없으면 판매 목록과 보유 카드를 다시 조회한다.
    onError: (error, { isCurrentSession }) => {
      if (!isCurrentSession()) return

      if (isMutationOutcomeUnknown(error)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.listings.lists })
        void queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
        void queryClient.invalidateQueries({ queryKey: queryKeys.sales.all })
        return
      }

      if (error.code === 'INSUFFICIENT_AVAILABLE_QUANTITY' || error.code === 'INVENTORY_NOT_FOUND') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all })
      }
    },
  })
}
