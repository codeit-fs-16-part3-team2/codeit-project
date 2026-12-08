'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/queryKeys'
import { getListings } from '../api/listings'

export function useListings({ q = '' } = {}) {
  const params = { q: q || undefined, sort: 'newest', limit: 20 }

  return useQuery({
    queryKey: queryKeys.listings.list(params),
    queryFn: ({ signal }) => getListings(params, { signal }),
    staleTime: 30_000,
  })
}
