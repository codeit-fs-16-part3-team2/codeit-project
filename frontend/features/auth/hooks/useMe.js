'use client'

import { useQuery } from '@tanstack/react-query'
import { getMe } from '@/features/auth/api/authApi'
import { queryKeys } from '@/shared/queryKeys'

export function useMe() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: queryKeys.me,
    queryFn: getMe,
    retry: false,
  })

  const authError = isError && error?.code !== 'AUTH_REQUIRED' ? error : null

  return {
    me: data ?? null,
    isLoading,
    isLoggedIn: !!data,
    error: authError,
  }
}