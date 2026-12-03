'use client'

import Link from 'next/link'
import SharedHeader from '../../shared/components/SharedHeader'
import { useMe } from '@/features/auth/hooks/useMe'
import styles from './MemberHeader.module.scss'

export default function MemberHeader() {
  const { me } = useMe()
  return (
    <SharedHeader className="member-header">
      <div className={styles.account}>
        <span className={styles.points}>
          {me ? `${me.pointBalance.toLocaleString()} P` : '-P'}
        </span>
        <button type="button" className={styles.notification} aria-label="알림" disabled>
          <span className={styles.bell} aria-hidden="true" />
        </button>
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
        <button type="button" className={styles.logout} disabled>로그아웃</button>
      </div>
    </SharedHeader>
  )
}
