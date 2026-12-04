'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useMe } from '@/features/auth/hooks/useMe'

export default function GuestGuard({ children }) {
  const router = useRouter()
  const { isLoading, isLoggedIn, error } = useMe()

  useEffect(() => {
    if (!isLoading && isLoggedIn) {
      router.replace('/marketplace')
    }
  }, [isLoading, isLoggedIn, router])

  if (isLoading) {
    return <p>확인 중...</p>
  }

  if (error) {
    return <p role="alert">회원 정보를 확인하지 못했습니다: {error.message}</p>
  }

  if (isLoggedIn) {
    return null
  }

  return children
}