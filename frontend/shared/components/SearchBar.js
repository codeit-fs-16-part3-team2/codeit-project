import styles from './SearchBar.module.scss'

export default function SearchBar({
  label = '포토카드 검색',
  size = 'small',
  className = '',
  onSearchSubmit,
  ...inputProps
}) {
  const searchClass = `${styles.search} ${size === 'large' ? styles.large : ''} ${className}`
  const field = (
    <>
      <span className={styles.srOnly}>{label}</span>
      <input placeholder="검색" {...inputProps} type="search" />
    </>
  )
  const icon = (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="10" cy="10" r="6" />
      <path d="m15 15 5 5" />
    </svg>
  )

  if (onSearchSubmit) {
    return (
      <form className={searchClass} onSubmit={onSearchSubmit} role="search">
        <label>{field}</label>
        <button className={styles.submit} type="submit" aria-label="검색 실행">{icon}</button>
      </form>
    )
  }

  return (
    <label className={searchClass}>
      {field}
      {icon}
    </label>
  )
}
