'use client'

import { useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/shared/queryKeys'
import { markNotificationAsRead } from '../api/notifications'

export function useReadNotification(userId) {
  const queryClient = useQueryClient()
  const meQuery = queryClient.getQueryCache().find({ queryKey: queryKeys.me, exact: true })
  const readState = useMemo(() => ({ pending: new Set(), completed: new Set() }), [meQuery, userId])
  const [requests, setRequests] = useState(() => new Map())

  function clearRequest(notificationId, readState) {
    setRequests((current) => {
      if (current.get(notificationId)?.readState !== readState) return current

      const next = new Map(current)
      next.delete(notificationId)
      return next
    })
  }

  function isCurrentSession() {
    return Boolean(userId) &&
      queryClient.getQueryCache().find({ queryKey: queryKeys.me, exact: true }) === meQuery &&
      queryClient.getQueryData(queryKeys.me)?.id === userId
  }

  const mutation = useMutation({
    mutationFn: ({ notificationId, isCurrentSession }) =>
      markNotificationAsRead(notificationId, isCurrentSession),
    retry: false,
    onSuccess: async (notification, { notificationId, isCurrentSession, readState }) => {
      if (!isCurrentSession()) return

      // 읽음 처리 전에 시작한 조회가 PATCH 응답을 덮어쓰지 않게 한다.
      await queryClient.cancelQueries({ queryKey: queryKeys.notifications.all })
      if (!isCurrentSession()) return

      const cachedPages = queryClient.getQueriesData({ queryKey: queryKeys.notifications.all })
      for (const [queryKey, page] of cachedPages) {
        if (!page?.items?.some((item) => item.id === notificationId)) continue

        // 해당 페이지의 재조회가 실패해도 서버가 확인한 읽음 상태를 표시한다.
        queryClient.setQueryData(queryKey, (current) => ({
          ...current,
          items: current.items.map((item) => item.id === notificationId
            ? { ...item, readAt: notification.readAt }
            : item),
        }))
      }

      // 재조회가 늦거나 실패해도 이미 읽음 처리한 알림을 다시 요청하지 않는다.
      readState.completed.add(notificationId)
      clearRequest(notificationId, readState)
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
    },
    // useMutation의 마지막 요청 상태와 별도로 각 요청의 실패를 보관한다.
    onError: (error, { notificationId, isCurrentSession, readState }) => {
      if (!isCurrentSession()) return

      setRequests((current) => new Map(current).set(notificationId, { readState, error }))
    },
    onSettled: (_data, _error, { notificationId, readState }) => {
      readState.pending.delete(notificationId)
    },
  })

  function isReading(notificationId) {
    const request = requests.get(notificationId)
    return request?.readState === readState && !request.error
  }

  const error = [...requests.values()].find((request) =>
    request.readState === readState && request.error,
  )?.error ?? null

  function readNotification(notification) {
    if (!isCurrentSession() || notification.readAt !== null) return
    if (readState.pending.has(notification.id) || readState.completed.has(notification.id)) return

    // 같은 ID의 연속 클릭만 차단하고 다른 알림은 동시에 읽음 처리한다.
    readState.pending.add(notification.id)
    setRequests((current) => new Map(current).set(notification.id, { readState, error: null }))
    mutation.mutate({ notificationId: notification.id, isCurrentSession, readState })
  }

  return {
    readNotification,
    isReading,
    error,
  }
}
