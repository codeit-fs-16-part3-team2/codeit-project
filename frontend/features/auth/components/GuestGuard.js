'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useMe } from '@/features/auth/hooks/useMe'

export default function GuestGuard({ children }) {
  const router = useRouter()
  const { isLoading, isLoggedIn } = useMe()

  useEffect(() => {
    if (!isLoading && isLoggedIn) {
      router.replace('/marketplace')
    }
  }, [isLoading, isLoggedIn, router])

  if (isLoading) {
    return <p>확인 중...</p>
  }

  if (isLoggedIn) {
    return null
  }

  return children
}