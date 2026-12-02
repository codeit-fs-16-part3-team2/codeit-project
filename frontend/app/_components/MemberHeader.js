import Link from 'next/link'
import SharedHeader from '../../shared/components/SharedHeader'
import styles from './MemberHeader.module.scss'

export default function MemberHeader() {
  return (
    <SharedHeader className="member-header">
      <div className={styles.account}>
        <span className={styles.points}>1,540 P</span>
        <button type="button" className={styles.notification} aria-label="알림" disabled>
          <span className={styles.bell} aria-hidden="true" />
        </button>
        <details className={styles.profile}>
          <summary className={styles.nickname}>유디</summary>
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
