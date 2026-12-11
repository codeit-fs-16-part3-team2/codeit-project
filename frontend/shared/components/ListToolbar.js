import SearchBar from './SearchBar'
import styles from './ListToolbar.module.scss'

export default function ListToolbar({ label, searchLabel, searchInputProps, searchSuggestionsProps, onSearchSubmit, sortLabel, sort, sortOptions, onSortChange, filterFirstOnMobile = false, children }) {
  return (
    <div className={filterFirstOnMobile ? `${styles.toolbar} ${styles.filterFirst}` : styles.toolbar} role="group" aria-label={label}>
      <SearchBar label={searchLabel} size="large" className={styles.search} onSearchSubmit={onSearchSubmit} {...searchInputProps} {...searchSuggestionsProps} />
      {children}
      {sortOptions?.length > 0 && (
        <label className={styles.sort}>
          <select aria-label={sortLabel} value={sort} onChange={(event) => onSortChange(event.target.value)}>
            {sortOptions.map(({ value, label: optionLabel }) => (
              <option key={value} value={value}>{optionLabel}</option>
            ))}
          </select>
        </label>
      )}
    </div>
  )
}
