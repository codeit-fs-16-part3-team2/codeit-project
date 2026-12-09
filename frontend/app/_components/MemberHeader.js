'use client'

import { useEffect, useRef, useState } from 'react'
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
  const profileRef = useRef(null)
  const points = me ? me.pointBalance.toLocaleString() + ' P' : '- P'

  function closeProfile() {
    if (profileRef.current) profileRef.current.open = false
  }

  useEffect(() => {
    function handleOutsideClick(event) {
      const profile = profileRef.current
      if (!profile?.open) return

      // 모바일 배경은 details의 가상 요소이므로 이벤트 대상은 details다.
      if (event.target === profile || !profile.contains(event.target)) closeProfile()
    }

    function handleEscape(event) {
      const profile = profileRef.current
      if (event.key !== 'Escape' || event.defaultPrevented || !profile?.open) return

      closeProfile()
      if (profile.contains(document.activeElement)) profile.querySelector('summary')?.focus()
    }

    document.addEventListener('click', handleOutsideClick, true)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('click', handleOutsideClick, true)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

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
    <SharedHeader className={`member-header ${styles.header}`}>
      <div className={styles.account}>
        <span className={styles.points}>{points}</span>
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
        <details className={styles.profile} ref={profileRef}>
          <summary className={styles.nickname}>{me ? me.nickname : '-'}</summary>
          <div className={styles.menu}>
            <div className={styles.profileInfo}>
              <p className={styles.greeting}>{me ? '안녕하세요, ' + me.nickname + '님!' : '안녕하세요!'}</p>
              <dl className={styles.balance}>
                <dt>보유 포인트</dt>
                <dd>{points}</dd>
              </dl>
            </div>
            <nav aria-label="회원 메뉴">
              <ul>
                <li><Link href="/marketplace" onClick={closeProfile}>마켓플레이스</Link></li>
                <li><Link href="/my-gallery" onClick={closeProfile}>마이갤러리</Link></li>
                <li><Link href="/my-sales" onClick={closeProfile}>판매 중인 포토카드</Link></li>
              </ul>
            </nav>
          </div>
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
