'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/queryKeys'
import { getInventory } from '../api/inventory'

export function useInventory({ q = '', grade, genre, sort = 'newest', page = 1 } = {}) {
  const params = { q: q || undefined, grade, genre, sort, page, pageSize: 18 }

  return useQuery({
    queryKey: queryKeys.inventory.list(params),
    queryFn: ({ signal }) => getInventory(params, { signal }),
    // 같은 검색·필터·정렬 조건에서 페이지를 옮길 때만 직전 목록을 표시한다.
    placeholderData: (previousData, previousQuery) => {
      const previousParams = previousQuery?.queryKey.at(-1)
      const sameConditions = previousParams?.q === params.q &&
        previousParams?.grade === params.grade &&
        previousParams?.genre === params.genre &&
        previousParams?.sort === params.sort &&
        previousParams?.pageSize === params.pageSize

      return sameConditions && previousData?.items.length > 0 ? previousData : undefined
    },
    staleTime: 30_000,
  })
}
