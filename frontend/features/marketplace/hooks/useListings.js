'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/queryKeys'
import { getListings } from '../api/listings'

export function useListings() {
  const params = { sort: 'newest', limit: 20 }

  return useQuery({
    queryKey: queryKeys.listings.list(params),
    queryFn: ({ signal }) => getListings(params, { signal }),
    select: (response) => response.data,
  })
}
