import { apiClient } from '@/shared/api/client'

// 상자를 열 수 있는지와 다음 이용 시각을 서버에 조회한다.
export function getPointBoxStatus({ signal } = {}) {
  return apiClient('/me/point-box', { signal })
}

// 현재 회원의 상자를 열고 보상, 갱신된 잔액, 다음 이용 시각을 받는다.
export function openPointBox(isCurrentSession) {
  return apiClient('/me/point-box/open', {
    method: 'POST',
    isCurrentSession,
  })
}
