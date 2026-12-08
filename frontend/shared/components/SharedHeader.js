import styles from './SharedHeader.module.scss'
import Link from 'next/link'

export default function SharedHeader({ children, className = '' }) {
  return (
    <header className={`${styles.header} ${className}`}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand}>
          최애<span className={styles.brandAccent}>의</span>포토
        </Link>
        {children}
      </div>
    </header>
  )
}
