'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/queryKeys'
import { getInventory } from '../api/inventory'

export function useInventory({ q = '' } = {}) {
  const params = { q: q || undefined, sort: 'newest', page: 1, pageSize: 20 }

  return useQuery({
    queryKey: queryKeys.inventory.list(params),
    queryFn: ({ signal }) => getInventory(params, { signal }),
    staleTime: 30_000,
  })
}
