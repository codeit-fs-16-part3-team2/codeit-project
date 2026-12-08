'use client'

import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import { queryKeys } from '@/shared/queryKeys'
import { getPointBoxStatus, openPointBox } from '../api/pointBoxApi'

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

    const remainingMs = Math.max(0, Date.parse(nextEligibleAt) - Date.now())
    // 기기 시각이 달라도 버튼을 직접 켜지 않고 서버에 개봉 가능 여부를 확인한다.
    const timer = setTimeout(() => void refetch({ cancelRefetch: false }), remainingMs)

    // 화면을 닫거나 다음 이용 시각이 바뀌면 이전 타이머를 취소한다.
    return () => clearTimeout(timer)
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
    // 이전 세션에서 받은 인증 오류가 현재 로그인에 영향을 주지 않게 한다.
    mutationFn: ({ isCurrentSession }) => openPointBox(isCurrentSession),
    retry: false,
    // 결과는 바로 보여주고, 상자 상태와 잔액은 뒤에서 다시 조회한다.
    onSuccess: (_result, { isCurrentSession }) => {
      if (!isCurrentSession()) return

      void refreshPointBoxAndBalance()
    },
    // 대기 오류나 결과를 알 수 없는 오류가 나면 최신 상태를 확인한다.
    onError: (error, { isCurrentSession }) => {
      if (!isCurrentSession()) return

      if (error.code === 'POINT_BOX_COOLDOWN') {
        return refreshPointBoxStatus()
      }

      if (isMutationOutcomeUnknown(error)) {
        return refreshPointBoxAndBalance()
      }
    },
  })
}
