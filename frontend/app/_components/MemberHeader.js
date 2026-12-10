'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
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
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const profileId = useId()
  const profileTitleId = useId()
  const profileRef = useRef(null)
  const profileTriggerRef = useRef(null)
  const points = me ? me.pointBalance.toLocaleString('ko-KR') + ' P' : '- P'

  const positionProfile = useCallback(() => {
    const bounds = profileTriggerRef.current.getBoundingClientRect()
    const menu = profileRef.current
    menu.style.setProperty('--profile-top', `${Math.max(0, bounds.bottom)}px`)
    menu.style.setProperty('--profile-right', `${document.documentElement.clientWidth - bounds.right}px`)
  }, [])

  function openProfile() {
    if (profileRef.current.open) return

    positionProfile()
    profileRef.current.showModal()
    setIsProfileOpen(true)
  }

  function closeProfile() {
    profileRef.current?.close()
  }

  function handleProfileBackdrop(event) {
    if (event.target !== event.currentTarget) return

    const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect()
    const { clientX, clientY } = event
    if (clientX < left || clientX > right || clientY < top || clientY > bottom) closeProfile()
  }

  useEffect(() => {
    if (!isProfileOpen) return

    window.addEventListener('resize', positionProfile)
    window.addEventListener('scroll', positionProfile, { passive: true })
    return () => {
      window.removeEventListener('resize', positionProfile)
      window.removeEventListener('scroll', positionProfile)
    }
  }, [isProfileOpen, positionProfile])

  // 로그아웃한 뒤 이전 회원의 캐시를 정리하고 로그인 화면으로 이동한다.
  async function handleLogout() {
    setLogoutError('')
    setIsLoggingOut(true)

    try {
      await logout()
      await queryClient.cancelQueries({ queryKey: queryKeys.member })
      queryClient.removeQueries({ queryKey: queryKeys.member })
      closeProfile()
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
          <div className={styles.pointBox}>
            <PointBoxMenu
              key={`point-box-${me.id}`}
              member={me}
              memberError={memberError}
              refetchMember={refetchMember}
            />
          </div>
        )}
        <NotificationMenu
          key={`notifications-${me?.id}`}
          userId={me?.id}
        />
        <button
          ref={profileTriggerRef}
          type="button"
          className={styles.profileTrigger}
          aria-label={me ? `${me.nickname} 프로필 메뉴` : '프로필 메뉴'}
          aria-haspopup="dialog"
          aria-expanded={isProfileOpen}
          aria-controls={profileId}
          onClick={openProfile}
        >
          <span className={styles.nickname}>{me?.nickname ?? '-'}</span>
          <span className={styles.menuIcon} aria-hidden="true" />
        </button>
        <dialog
          id={profileId}
          ref={profileRef}
          className={styles.menu}
          aria-labelledby={profileTitleId}
          onClose={() => setIsProfileOpen(false)}
          onClick={handleProfileBackdrop}
        >
          <button type="button" className={styles.closeProfile} aria-label="프로필 메뉴 닫기" onClick={closeProfile}>×</button>
          <div className={styles.profileInfo}>
            <h2 className={styles.greeting} id={profileTitleId}>{me ? `안녕하세요, ${me.nickname}님!` : '안녕하세요!'}</h2>
            <dl className={styles.balance}>
              <dt>보유 포인트</dt>
              <dd>{points}</dd>
            </dl>
          </div>
          <nav aria-label="회원 메뉴">
            <ul>
              <li><Link href="/marketplace" onNavigate={closeProfile}>마켓플레이스</Link></li>
              <li><Link href="/my-gallery" onNavigate={closeProfile}>마이갤러리</Link></li>
              <li><Link href="/my-sales" onNavigate={closeProfile}>판매 중인 포토카드</Link></li>
            </ul>
          </nav>
          <div className={styles.drawerFooter}>
            {logoutError && <p className={styles.drawerError} role="alert">{logoutError}</p>}
            <button type="button" className={styles.logout} onClick={handleLogout} disabled={isLoggingOut}>
              {isLoggingOut ? '로그아웃 중...' : '로그아웃'}
            </button>
          </div>
        </dialog>
        <span className={styles.divider} aria-hidden="true" />
        <button
          type="button"
          className={`${styles.logout} ${styles.desktopLogout}`}
          onClick={handleLogout}
          disabled={isLoggingOut}
        >
          {isLoggingOut ? '로그아웃 중...' : '로그아웃'}
        </button>
        {logoutError && <p className={styles.logoutError} role="alert">{logoutError}</p>}
      </div>
    </SharedHeader>
  )
}
