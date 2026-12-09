'use client'

import { useId, useState } from 'react'
import { listingGrades, listingGenres } from '../constants/listingOptions'
import styles from './MarketplaceFilters.module.scss'

function DescriptionFilter({ value, onApply }) {
  function handleSubmit(event) {
    event.preventDefault()
    const input = event.currentTarget.elements.namedItem('description')
    const description = input.value.trim()
    if (!description) {
      input.setCustomValidity('설명에 포함할 내용을 입력해 주세요.')
      input.reportValidity()
      return
    }

    onApply('description', description)
    event.currentTarget.closest('details').open = false
  }

  return (
    <form className={styles.descriptionForm} onSubmit={handleSubmit}>
      <label>
        설명에 포함할 내용
        <input
          name="description"
          type="text"
          defaultValue={value}
          required
          onInput={(event) => event.currentTarget.setCustomValidity('')}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) {
              event.preventDefault()
            }
          }}
        />
      </label>
      <button type="submit">적용</button>
    </form>
  )
}

export default function MarketplaceFilters({ filterBy, filterValue, onFilterChange }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const panelId = useId()

  return (
    <div className={styles.controls}>
      <button
        type="button"
        className={`${styles.mobileToggle} ${filterBy ? styles.active : ''}`}
        aria-label={filterBy ? '필터 열기, 필터 적용 중' : '필터 열기'}
        aria-expanded={mobileOpen}
        aria-controls={panelId}
        onClick={() => setMobileOpen((open) => !open)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18M8 3v6m8 0v6M8 15v6" /></svg>
      </button>
      <div id={panelId} className={`${styles.panel} ${mobileOpen ? styles.open : ''}`}>
        <p className={styles.hint}>필터는 한 번에 하나만 적용돼요.</p>
        <label className={filterBy === 'grade' ? styles.active : ''}>
          <span className={styles.srOnly}>등급 필터</span>
          <select value={filterBy === 'grade' ? filterValue : ''} onChange={(event) => onFilterChange('grade', event.target.value)}>
            <option value="">등급 전체</option>
            {listingGrades.map((grade) => <option key={grade} value={grade}>{grade}</option>)}
          </select>
        </label>
        <label className={filterBy === 'genre' ? styles.active : ''}>
          <span className={styles.srOnly}>장르 필터</span>
          <select value={filterBy === 'genre' ? filterValue : ''} onChange={(event) => onFilterChange('genre', event.target.value)}>
            <option value="">장르 전체</option>
            {listingGenres.map((genre) => <option key={genre} value={genre}>{genre}</option>)}
          </select>
        </label>
        <details className={`${styles.description} ${filterBy === 'description' ? styles.active : ''}`}>
          <summary>설명{filterBy === 'description' ? ' 적용 중' : ''}</summary>
          <DescriptionFilter
            key={filterBy === 'description' ? filterValue : ''}
            value={filterBy === 'description' ? filterValue : ''}
            onApply={onFilterChange}
          />
        </details>
        <label className={filterBy === 'soldOut' ? styles.active : ''}>
          <span className={styles.srOnly}>매진 여부 필터</span>
          <select value={filterBy === 'soldOut' ? filterValue : ''} onChange={(event) => onFilterChange('soldOut', event.target.value)}>
            <option value="">매진 여부 전체</option>
            <option value="false">매진 아님</option>
            <option value="true">매진</option>
          </select>
        </label>
        {filterBy && (
          <button type="button" className={styles.clear} onClick={() => onFilterChange()}>
            필터 해제
          </button>
        )}
      </div>
    </div>
  )
}
