'use client'

import { useState } from 'react'
import { useQueries } from '@tanstack/react-query'
import { queryKeys } from '@/shared/queryKeys'
import { getNotifications } from '../api/notifications'

const PAGE_SIZE = 20

export function useNotifications(userId) {
  const [pageCount, setPageCount] = useState(1)
  const queries = useQueries({
    queries: Array.from({ length: pageCount }, (_, index) => {
      const page = index + 1

      return {
        queryKey: queryKeys.notifications.list({ userId, page, pageSize: PAGE_SIZE }),
        queryFn: ({ signal }) =>
          getNotifications({ page, pageSize: PAGE_SIZE }, { signal }),
        enabled: Boolean(userId),
        // 회원 화면 진입·탭 복귀 시 갱신하는 기존 알림 정책을 유지한다.
        staleTime: 0,
        retry: false,
      }
    }),
  })

  const firstPage = queries[0]
  const nextPages = queries.slice(1)
  const pages = queries.map((query) => query.data).filter(Boolean)
  const lastPage = queries[pageCount - 1].data
  const isFetching = queries.some((query) => query.isFetching || query.isPaused)
  const failedPages = nextPages.filter((query) => query.isError)
  const isFetchNextPageError = failedPages.length > 0
  const isFetchingNextPage = nextPages.some((query) => query.isFetching && !query.data)
  const hasMorePages = Boolean(
    firstPage.data && lastPage?.items.length > 0 &&
    // 후속 페이지가 더 큰 전체 개수를 받았다면 다음 페이지를 막지 않는다.
    pageCount * PAGE_SIZE < Math.max(...pages.map((page) => page.totalItems)),
  )

  function fetchNextPage() {
    if (!userId || isFetching || firstPage.isError) return

    // 실패한 페이지부터 복구하고, 그동안 표시하던 목록은 유지한다.
    if (isFetchNextPageError) {
      return Promise.all(failedPages.map((query) => query.refetch({ cancelRefetch: false })))
    }

    if (!hasMorePages) return

    // 같은 렌더에서 하단 감지가 반복돼도 다음 페이지를 한 번만 추가한다.
    setPageCount((current) => current === pageCount ? current + 1 : current)
  }

  function refetch(options) {
    return Promise.all(queries.map((query) => query.refetch(options)))
  }

  return {
    pages,
    // 후속 페이지 재조회 실패가 배지 갱신을 막지 않도록 첫 페이지를 사용한다.
    unreadCount: userId ? firstPage.data?.unreadCount : undefined,
    isPending: firstPage.isPending,
    isError: firstPage.isError,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage: hasMorePages || isFetchNextPageError,
    fetchNextPage,
    refetch,
  }
}
