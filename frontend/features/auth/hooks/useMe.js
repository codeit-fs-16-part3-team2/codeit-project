'use client'

import { useQuery } from '@tanstack/react-query'
import { getMe } from '@/features/auth/api/authApi'
import { queryKeys } from '@/shared/queryKeys'

export function useMe() {
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.me,
    queryFn: getMe,
    retry: false,
  })

  return {
    me: data ?? null,
    isLoading,
    isLoggedIn: !!data,
  }
}