'use client'

import { useQuery } from '@tanstack/react-query'
import { getMe } from '@/features/auth/api/authApi'
import { queryKeys } from '@/shared/queryKeys'

export function useMe() {
  const { data, isLoading, isError } = useQuery({
    queryKey: queryKeys.me,
    queryFn: getMe,
    retry: false,
  })

  const me = isError ? null : (data ?? null)

  return { me, isLoading, isLoggedIn: !!me }
}