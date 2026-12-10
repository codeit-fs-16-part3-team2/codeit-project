'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import SharedHeader from '../../shared/components/SharedHeader'
import styles from './GuestHeader.module.scss'

export default function GuestHeader() {
  const pathname = usePathname()
  if (pathname === '/login' || pathname === '/signup') return null

  const isLanding = pathname === '/'

  return (
    <SharedHeader className={isLanding ? styles.landing : ''}>
      <nav className={styles.nav} aria-label="계정">
        {isLanding && (
          <details className={styles.mobileMenu}>
            <summary aria-label="계정 메뉴">
              <span aria-hidden="true" />
            </summary>
            <div className={styles.menuPanel}>
              <Link href="/signup" className={styles.link}>회원가입</Link>
            </div>
          </details>
        )}
        <Link href="/login" className={styles.link}>로그인</Link>
        <Link href="/signup" className={styles.signup}>회원가입</Link>
      </nav>
    </SharedHeader>
  )
}
