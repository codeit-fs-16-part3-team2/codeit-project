import styles from './SharedHeader.module.scss'

export default function SharedHeader({ children }) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <span className={styles.brand}>
          최애<span className={styles.brandAccent}>의</span>포토
        </span>
        {children}
      </div>
    </header>
  )
}
