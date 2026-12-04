import styles from './SearchBar.module.scss'

export default function SearchBar({
  label = '포토카드 검색',
  size = 'small',
  className = '',
  ...inputProps
}) {
  return (
    <label className={`${styles.search} ${size === 'large' ? styles.large : ''} ${className}`}>
      <span className={styles.srOnly}>{label}</span>
      <input placeholder="검색" {...inputProps} type="search" />
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 5 5" />
      </svg>
    </label>
  )
}
