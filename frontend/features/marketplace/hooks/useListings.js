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
    staleTime: 30_000,
  })
}
