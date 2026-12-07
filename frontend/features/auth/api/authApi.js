import { apiClient } from '@/shared/api/client'

export function signup(input) {
  return apiClient('/auth/signup', {
    method: 'POST',
    body: input,
  })
}

export function login(input) {
  return apiClient('/auth/login', {
    method: 'POST',
    body: input,
  })
}

export function logout() {
  return apiClient('/auth/logout', {
    method: 'POST',
  })
}

// 현재 로그인한 회원 정보를 조회하고, 조회 취소 신호를 API 요청에 전달한다.
export function getMe({ signal } = {}) {
  return apiClient('/me', { signal })
}
