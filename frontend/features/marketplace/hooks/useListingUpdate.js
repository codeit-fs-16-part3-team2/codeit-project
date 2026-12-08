'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import { queryKeys } from '@/shared/queryKeys'
import { updateListing } from '../api/listings'

// 서버에 판매 정보를 저장하고, 현재 로그인에서 사용하는 목록과 상세를 갱신한다.
export function useListingUpdate(listingId) {
  const queryClient = useQueryClient()

  // 장당 가격이 요청에 포함되면 목록도 갱신하고, 상세는 항상 다시 읽는다.
  function refreshListing(changes) {
    if (Object.hasOwn(changes, 'unitPrice')) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.listings.lists })
    }

    return queryClient.invalidateQueries({ queryKey: queryKeys.listings.detail(listingId), exact: true })
  }

  return useMutation({
    // 세션 확인 함수를 전달해 이전 요청의 인증 오류가 현재 로그인에 영향을 주지 않게 한다.
    mutationFn: ({ changes, isCurrentSession }) => updateListing(listingId, changes, isCurrentSession),
    retry: false,
    // 저장이 끝나면 서버에 기록된 판매 상세를 다시 읽는다.
    onSuccess: (_updatedListing, { changes, isCurrentSession }) => {
      if (!isCurrentSession()) return

      return refreshListing(changes)
    },
    // 오류로 저장 여부를 알 수 없으면 서버의 현재 판매 정보를 확인한다.
    onError: (error, { changes, isCurrentSession }) => {
      if (!isCurrentSession() || !isMutationOutcomeUnknown(error)) return

      return refreshListing(changes)
    },
  })
}
