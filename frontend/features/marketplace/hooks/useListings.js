'use client'

import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/queryKeys'
import { SEARCH_SUGGESTION_LIMIT } from '../../../shared/constants/search'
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

// 목록의 무한 쿼리와 분리해 첫 묶음의 카드 이름만 자동완성에 사용한다.
export function useListingSuggestions({ q = '', filterBy, filterValue, sort = 'newest' } = {}) {
  const params = { q, filterBy, filterValue, sort, limit: SEARCH_SUGGESTION_LIMIT }

  return useQuery({
    queryKey: queryKeys.listings.suggestions(params),
    queryFn: ({ signal }) => getListings(params, { signal }),
    select: (data) => [...new Set(data.items.map(({ card }) => card.name))].slice(0, SEARCH_SUGGESTION_LIMIT),
    enabled: Boolean(q),
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
