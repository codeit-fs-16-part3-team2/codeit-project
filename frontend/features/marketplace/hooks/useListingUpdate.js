'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import { queryKeys } from '@/shared/queryKeys'
import { updateListing } from '../api/listings'

// 서버에 판매 정보를 저장하고, 현재 로그인에서 사용하는 목록과 상세를 갱신한다.
export function useListingUpdate(listingId) {
  const queryClient = useQueryClient()
  const detailKey = queryKeys.listings.detail(listingId)

  // 장당 가격이 요청에 포함되면 목록도 갱신하고, 상세는 항상 다시 읽는다.
  function refreshListing(changes) {
    if (Object.hasOwn(changes, 'unitPrice')) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.listings.lists })
    }

    return queryClient.invalidateQueries({ queryKey: detailKey, exact: true })
  }

  return useMutation({
    // 세션 확인 함수를 전달해 이전 요청의 인증 오류가 현재 로그인에 영향을 주지 않게 한다.
    mutationFn: ({ changes, isCurrentSession }) => updateListing(listingId, changes, isCurrentSession),
    retry: false,
    // 저장된 항목을 상세에 먼저 표시하고 최신 판매 정보는 백그라운드에서 조회한다.
    onSuccess: async (updatedListing, { changes, isCurrentSession }) => {
      if (!isCurrentSession()) return

      await queryClient.cancelQueries({ queryKey: detailKey, exact: true })
      if (!isCurrentSession()) return

      // 요청한 항목의 서버 응답만 골라 다른 거래로 바뀐 재고와 판매 상태를 유지한다.
      const updatedFields = Object.fromEntries(
        Object.keys(changes).map((field) => [field, updatedListing[field]]),
      )
      queryClient.setQueryData(detailKey, (currentListing) => {
        if (!currentListing) return currentListing

        return { ...currentListing, ...updatedFields }
      })
      void refreshListing(changes)
    },
    // 오류로 저장 여부를 알 수 없으면 서버의 현재 판매 정보를 확인한다.
    onError: (error, { changes, isCurrentSession }) => {
      if (!isCurrentSession() || !isMutationOutcomeUnknown(error)) return

      return refreshListing(changes)
    },
  })
}
