'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/queryKeys'
import { getNotifications } from '../api/notifications'

export function useNotifications({ page = 1, pageSize = 20, enabled = true } = {}) {
  const params = { page, pageSize }

  return useQuery({
    queryKey: queryKeys.notifications.list(params),
    queryFn: ({ signal }) => getNotifications(params, { signal }),
    enabled,
    staleTime: 0,
    retry: false,
  })
}
