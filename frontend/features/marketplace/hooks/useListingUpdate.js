'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/queryKeys'
import { updateListing } from '../api/listings'

// 서버에 판매 정보를 저장하고, 현재 로그인에서 사용하는 목록과 상세를 갱신한다.
export function useListingUpdate(listingId) {
  const queryClient = useQueryClient()

  return useMutation({
    // 세션 확인 함수를 전달해 이전 요청의 인증 오류가 현재 로그인에 영향을 주지 않게 한다.
    mutationFn: ({ changes, isCurrentSession }) => updateListing(listingId, changes, isCurrentSession),
    retry: false,
    // 가격을 수정했을 때만 목록을 갱신한다. 상세는 동시 구매로 바뀐 재고까지 다시 읽는다.
    onSuccess: (_updatedListing, { changes, isCurrentSession }) => {
      if (!isCurrentSession()) return

      if (Object.hasOwn(changes, 'unitPrice')) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.listings.lists })
      }

      return queryClient.invalidateQueries({ queryKey: queryKeys.listings.detail(listingId), exact: true })
    },
  })
}
