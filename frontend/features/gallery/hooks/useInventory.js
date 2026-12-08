'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/queryKeys'
import { getInventory } from '../api/inventory'

export function useInventory({ q = '', page = 1 } = {}) {
  const params = { q: q || undefined, sort: 'newest', page, pageSize: 18 }

  return useQuery({
    queryKey: queryKeys.inventory.list(params),
    queryFn: ({ signal }) => getInventory(params, { signal }),
    // 같은 검색 결과의 페이지를 옮길 때만 직전 목록을 표시한다.
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey.at(-1)?.q === params.q && previousData?.items.length > 0
        ? previousData
        : undefined,
    staleTime: 30_000,
  })
}
