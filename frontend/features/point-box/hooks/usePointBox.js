'use client'

import { useEffect } from 'react'
import { CancelledError, onlineManager, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import { queryKeys } from '@/shared/queryKeys'
import { getPointBoxStatus, openPointBox } from '../api/pointBoxApi'

const COOLDOWN_RECHECK_MS = 15_000

// 상자 상태를 조회하고, 화면을 보고 있는 동안 대기가 끝나면 서버에 다시 확인한다.
export function usePointBoxStatus(isOpen) {
  const status = useQuery({
    queryKey: queryKeys.pointBox,
    queryFn: getPointBoxStatus,
    enabled: isOpen,
    retry: false,
  })

  const { data, dataUpdatedAt, errorUpdatedAt, fetchStatus, refetch } = status
  const nextEligibleAt = data?.eligible === false ? data.nextEligibleAt : null
  const lastCheckedAt = Math.max(dataUpdatedAt, errorUpdatedAt)

  // 조회가 끝날 때마다 다시 예약하므로 대기 시각이 같거나 조회에 실패해도 복구할 수 있다.
  useEffect(() => {
    if (!isOpen || !nextEligibleAt || fetchStatus !== 'idle') return

    const remainingMs = Date.parse(nextEligibleAt) - Date.now()
    const delay = remainingMs > 0 ? remainingMs : COOLDOWN_RECHECK_MS
    const timer = setTimeout(() => void refetch({ cancelRefetch: false }), delay)

    // 모달이 닫히거나 서버가 개봉 가능 상태를 반환하면 타이머를 정리한다.
    return () => clearTimeout(timer)
  }, [isOpen, nextEligibleAt, lastCheckedAt, fetchStatus, refetch])

  return status
}

// 개봉 요청을 한 번 보내고, 서버 응답에 따라 상자 상태와 잔액을 다시 조회한다.
export function useOpenPointBox() {
  const queryClient = useQueryClient()

  // 개봉을 요청한 회원의 상자 상태만 다시 조회한다.
  function refreshPointBoxStatus() {
    return queryClient.invalidateQueries({ queryKey: queryKeys.pointBox, exact: true })
  }

  // 화면에 표시한 잔액과 상자 상태를 서버의 최신 값으로 맞춘다.
  function refreshPointBoxAndBalance() {
    return Promise.all([
      refreshPointBoxStatus(),
      queryClient.invalidateQueries({ queryKey: queryKeys.me, exact: true }),
    ])
  }

  return useMutation({
    // 전송 직전에 연결과 세션을 확인한다. 개봉 요청을 재연결까지 대기시키지 않는다.
    mutationFn: ({ isCurrentSession }) => {
      if (!onlineManager.isOnline() || !isCurrentSession()) throw new CancelledError()

      return openPointBox(isCurrentSession)
    },
    networkMode: 'always',
    retry: false,
    // 개봉 응답으로 대기 상태를 먼저 반영하고 서버의 최신 상태와 잔액을 다시 조회한다.
    onSuccess: ({ nextEligibleAt }, { isCurrentSession }) => {
      if (!isCurrentSession()) return

      queryClient.setQueryData(queryKeys.pointBox, { eligible: false, nextEligibleAt })
      void refreshPointBoxAndBalance()
    },
    // 대기 오류나 결과를 알 수 없는 오류가 나면 최신 상태를 확인한다.
    onError: (error, { isCurrentSession }) => {
      if (error instanceof CancelledError || !isCurrentSession()) return

      if (error.code === 'POINT_BOX_COOLDOWN') {
        return refreshPointBoxStatus()
      }

      if (isMutationOutcomeUnknown(error)) {
        return refreshPointBoxAndBalance()
      }
    },
  })
}
