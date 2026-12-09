'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import SharedHeader from '../../shared/components/SharedHeader'
import { useMe } from '@/features/auth/hooks/useMe'
import { logout } from '@/features/auth/api/authApi'
import NotificationMenu from '@/features/notifications/components/NotificationMenu'
import PointBoxMenu from '@/features/point-box/components/PointBoxMenu'
import { queryKeys } from '@/shared/queryKeys'
import styles from './MemberHeader.module.scss'

// 회원의 잔액과 회원 전용 메뉴를 공통 헤더에 표시한다.
export default function MemberHeader() {
  const router = useRouter()
  const { me, error: memberError, refetch: refetchMember } = useMe()
  const queryClient = useQueryClient()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  // 로그아웃한 뒤 이전 회원의 캐시를 정리하고 로그인 화면으로 이동한다.
  async function handleLogout() {
    setLogoutError('')
    setIsLoggingOut(true)

    try {
      await logout()
      await queryClient.cancelQueries({ queryKey: queryKeys.member })
      queryClient.removeQueries({ queryKey: queryKeys.member })
      router.replace('/login')
    } catch (error) {
      setLogoutError(error.message)
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <SharedHeader className="member-header">
      <div className={styles.account}>
        <span className={styles.points}>
          {me ? `${me.pointBalance.toLocaleString()} P` : '- P'}
        </span>
        {me && (
          <PointBoxMenu
            key={`point-box-${me.id}`}
            member={me}
            memberError={memberError}
            refetchMember={refetchMember}
          />
        )}
        <NotificationMenu
          key={`notifications-${me?.id}`}
          userId={me?.id}
        />
        <details className={styles.profile}>
          <summary className={styles.nickname}>{me ? me.nickname : '-'}</summary>
          <nav className={styles.menu} aria-label="회원 메뉴">
            <ul>
              <li><Link href="/marketplace">마켓플레이스</Link></li>
              <li><Link href="/my-gallery">마이 갤러리</Link></li>
              <li><Link href="/my-sales">나의 판매 포토카드</Link></li>
            </ul>
          </nav>
        </details>
        <span className={styles.divider} aria-hidden="true" />
        <button
          type="button"
          className={styles.logout}
          onClick={handleLogout}
          disabled={isLoggingOut}
        >
          {isLoggingOut ? '로그아웃 중...' : '로그아웃'}
        </button>
        {logoutError && <p role="alert">{logoutError}</p>}
      </div>
    </SharedHeader>
  )
}
