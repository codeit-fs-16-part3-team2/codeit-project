'use client'

import { useQuery } from '@tanstack/react-query'
import { getMe } from '@/features/auth/api/authApi'
import { queryKeys } from '@/shared/queryKeys'

// 현재 회원 정보와 로그인 상태를 제공하고, 필요할 때 잔액 등을 다시 조회할 수 있게 한다.
export function useMe() {
  const { data, isLoading, isError, error, isFetching, refetch } = useQuery({
    queryKey: queryKeys.me,
    queryFn: getMe,
    retry: false,
  })

  const authError = isError && error?.code !== 'AUTH_REQUIRED' ? error : null

  return {
    me: data ?? null,
    isLoading,
    isFetching,
    refetch,
    isLoggedIn: !!data,
    error: authError,
  }
}