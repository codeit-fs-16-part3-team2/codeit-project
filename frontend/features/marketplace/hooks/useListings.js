'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/queryKeys'
import { getListings } from '../api/listings'

export function useListings({ q = '', filterBy, filterValue, sort = 'newest' } = {}) {
  const params = { q: q || undefined, filterBy, filterValue, sort, limit: 20 }

  return useInfiniteQuery({
    queryKey: queryKeys.listings.list(params),
    queryFn: ({ pageParam, signal }) => getListings({ ...params, cursor: pageParam }, { signal }),
    initialPageParam: null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    // 조건별 캐시는 즉시 표시하고, 재사용할 때 첫 묶음부터 백그라운드에서 갱신한다.
    staleTime: 0,
  })
}
