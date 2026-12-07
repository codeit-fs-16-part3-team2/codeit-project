'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useMe } from '@/features/auth/hooks/useMe'

// 로그인 상태를 확인해 회원 전용 화면을 열거나 로그인 화면으로 이동한다.
export default function MemberGuard({ children }) {
  const router = useRouter()
  const { isLoading, isLoggedIn, error } = useMe()

  useEffect(() => {
    if (!isLoading && !isLoggedIn) {
      router.replace('/login')
    }
  }, [isLoading, isLoggedIn, router])

  if (isLoading) {
    return <p>확인 중...</p>
  }

  // 로그인 여부를 확인할 수 없을 때 회원 정보 조회 오류를 보여준다.
  if (error && !isLoggedIn) {
    return <p role="alert">회원 정보를 확인하지 못했습니다: {error.message}</p>
  }

  if (!isLoggedIn) {
    return null
  }

  return children
}