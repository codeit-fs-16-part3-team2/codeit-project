'use client'

import { useId, useState } from 'react'
import styles from './SearchBar.module.scss'

export default function SearchBar({
  label = '포토카드 검색',
  size = 'small',
  className = '',
  onSearchSubmit,
  suggestions = [],
  isSuggestionsLoading = false,
  onSuggestionSelect,
  ...inputProps
}) {
  const listboxId = useId()
  const [isOpen, setIsOpen] = useState(false)
  const [activeSuggestion, setActiveSuggestion] = useState(null)
  const hasAutocomplete = Boolean(onSuggestionSelect)
  const showSuggestions = hasAutocomplete && isOpen && suggestions.length > 0
  const activeIndex = showSuggestions ? suggestions.indexOf(activeSuggestion) : -1
  const searchClass = `${styles.search} ${size === 'large' ? styles.large : ''} ${className}`

  function selectSuggestion(value) {
    onSuggestionSelect(value)
    setIsOpen(false)
    setActiveSuggestion(null)
  }

  function handleKeyDown(event) {
    inputProps.onKeyDown?.(event)
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return

    if (hasAutocomplete && suggestions.length > 0 && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault()
      setIsOpen(true)
      const nextIndex = event.key === 'ArrowDown'
        ? (activeIndex + 1) % suggestions.length
        : activeIndex <= 0 ? suggestions.length - 1 : activeIndex - 1
      setActiveSuggestion(suggestions[nextIndex])
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault()
      selectSuggestion(suggestions[activeIndex])
    } else if (event.key === 'Escape' && isOpen && hasAutocomplete) {
      event.preventDefault()
      setIsOpen(false)
      setActiveSuggestion(null)
    }
  }

  const field = (
    <>
      <span className={styles.srOnly}>{label}</span>
      <input
        placeholder="검색"
        {...inputProps}
        type="search"
        role={hasAutocomplete ? 'combobox' : undefined}
        autoComplete={hasAutocomplete ? 'off' : inputProps.autoComplete}
        aria-autocomplete={hasAutocomplete ? 'list' : undefined}
        aria-expanded={hasAutocomplete ? showSuggestions : undefined}
        aria-controls={showSuggestions ? listboxId : undefined}
        aria-activedescendant={activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined}
        onFocus={(event) => {
          setIsOpen(true)
          inputProps.onFocus?.(event)
        }}
        onBlur={(event) => {
          setIsOpen(false)
          setActiveSuggestion(null)
          inputProps.onBlur?.(event)
        }}
        onChange={(event) => {
          setIsOpen(true)
          setActiveSuggestion(null)
          inputProps.onChange?.(event)
        }}
        onKeyDown={handleKeyDown}
      />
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
      <form className={searchClass} onSubmit={(event) => {
        setIsOpen(false)
        setActiveSuggestion(null)
        onSearchSubmit(event)
      }} role="search">
        <label>{field}</label>
        <button className={styles.submit} type="submit" aria-label="검색 실행">{icon}</button>
        {showSuggestions && (
          <ul className={styles.suggestions} id={listboxId} role="listbox" aria-label="검색어 추천">
            {suggestions.map((value, index) => (
              <li key={value} role="presentation">
                <button
                  id={`${listboxId}-${index}`}
                  type="button"
                  role="option"
                  aria-selected={index === activeIndex}
                  tabIndex={-1}
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => selectSuggestion(value)}
                >{value}</button>
              </li>
            ))}
          </ul>
        )}
        {hasAutocomplete && isOpen && isSuggestionsLoading && !showSuggestions && (
          <p className={styles.suggestionsLoading} role="status">검색어 추천을 불러오고 있어요.</p>
        )}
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
