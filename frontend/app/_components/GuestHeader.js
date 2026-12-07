import Link from 'next/link'
import SharedHeader from '../../shared/components/SharedHeader'
import styles from './GuestHeader.module.scss'

export default function GuestHeader() {
  return (
    <SharedHeader>
      <nav className={styles.nav}>
        <Link href="/login" className={styles.link}>로그인</Link>
        <Link href="/signup" className={styles.link}>회원가입</Link>
      </nav>
    </SharedHeader>
  )
}