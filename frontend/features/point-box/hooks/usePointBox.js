'use client'

import { useEffect } from 'react'
import { CancelledError, onlineManager, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import { queryKeys } from '@/shared/queryKeys'
import { getPointBoxStatus, openPointBox } from '../api/pointBoxApi'

const COOLDOWN_RECHECK_MS = 15_000

// 상자 상태를 조회하고, 화면을 보고 있는 동안 대기가 끝나면 서버에 다시 확인한다.
export function usePointBoxStatus(isOpen, openedNextEligibleAt) {
  const status = useQuery({
    queryKey: queryKeys.pointBox,
    queryFn: getPointBoxStatus,
    enabled: isOpen,
    retry: false,
  })

  const { refetch } = status
  const nextEligibleAt = status.data?.nextEligibleAt ?? openedNextEligibleAt

  // 후속 조회가 늦거나 실패해도 개봉 응답의 다음 이용 시각을 사용할 수 있다.
  useEffect(() => {
    if (!isOpen || !nextEligibleAt) return

    let active = true

    // 기기 시계 때문에 조회가 빨랐다면 같은 대기 시각을 서버에 다시 확인한다.
    async function checkCooldown() {
      const result = await refetch({ cancelRefetch: false })
      if (!active || !result.isSuccess) return
      if (result.data.eligible || result.data.nextEligibleAt !== nextEligibleAt) return

      timer = setTimeout(checkCooldown, COOLDOWN_RECHECK_MS)
    }

    const remainingMs = Math.max(0, Date.parse(nextEligibleAt) - Date.now())
    let timer = setTimeout(checkCooldown, remainingMs)

    // 모달이 닫힌 뒤에는 진행 중인 조회가 끝나도 타이머를 다시 예약하지 않는다.
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [isOpen, nextEligibleAt, refetch])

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
    // 결과는 바로 보여주고, 상자 상태와 잔액은 뒤에서 다시 조회한다.
    onSuccess: (_result, { isCurrentSession }) => {
      if (!isCurrentSession()) return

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
