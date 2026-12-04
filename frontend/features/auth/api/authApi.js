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

export function getMe() {
  return apiClient('/me')
}
