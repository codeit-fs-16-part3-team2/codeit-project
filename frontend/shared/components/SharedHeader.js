import styles from './SharedHeader.module.scss'

export default function SharedHeader({ children, className = '' }) {
  return (
    <header className={`${styles.header} ${className}`}>
      <div className={styles.inner}>
        <span className={styles.brand}>
          최애<span className={styles.brandAccent}>의</span>포토
        </span>
        {children}
      </div>
    </header>
  )
}
