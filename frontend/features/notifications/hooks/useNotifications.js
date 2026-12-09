'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/queryKeys'
import { getNotifications } from '../api/notifications'

const PAGE_SIZE = 20

export function getNextNotificationPage(lastPage) {
  if (
    lastPage.items.length === 0 ||
    lastPage.page * lastPage.pageSize >= lastPage.totalItems
  ) {
    return undefined
  }

  return lastPage.page + 1
}

export function useNotifications(userId) {
  return useInfiniteQuery({
    queryKey: queryKeys.notifications.infinite({ userId, pageSize: PAGE_SIZE }),
    queryFn: ({ pageParam, signal }) =>
      getNotifications({ page: pageParam, pageSize: PAGE_SIZE }, { signal }),
    initialPageParam: 1,
    getNextPageParam: getNextNotificationPage,
    enabled: Boolean(userId),
    // 회원 화면 진입·탭 복귀 시 갱신하는 기존 알림 정책을 유지한다.
    staleTime: 0,
    retry: false,
  })
}
