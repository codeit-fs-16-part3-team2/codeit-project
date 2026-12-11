'use client'

import { useEffect, useId, useRef, useState } from 'react'
import styles from './ListFilters.module.scss'

function DescriptionFilter({ label, value, onApply }) {
  function handleClear(event) {
    const form = event.currentTarget.form
    const input = form.elements.namedItem('description')
    input.value = ''
    input.setCustomValidity('')
    form.closest('details').open = false
    onApply('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    const input = event.currentTarget.elements.namedItem('description')
    const description = input.value.trim()
    if (!description) {
      input.setCustomValidity('설명에 포함할 내용을 입력해 주세요.')
      input.reportValidity()
      return
    }

    onApply(description)
    event.currentTarget.closest('details').open = false
  }

  return (
    <form className={styles.descriptionForm} onSubmit={handleSubmit}>
      <label>
        {label}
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
      <div className={styles.descriptionActions}>
        {value && (
          <button type="button" className={styles.descriptionClear} aria-label="설명 필터 해제" onClick={handleClear}>해제</button>
        )}
        <button type="submit">적용</button>
      </div>
    </form>
  )
}

export default function ListFilters({ groups, values, onChange, single = false }) {
  const dialogRef = useRef(null)
  const toggleRef = useRef(null)
  const dialogId = useId()
  const titleId = useId()
  const [activeGroup, setActiveGroup] = useState(groups[0].key)
  const [draft, setDraft] = useState({})
  const currentGroup = groups.find((group) => group.key === activeGroup)
  const firstSelectedGroup = groups.find(({ key }) => values[key])
  const hasDraft = Object.values(draft).some(Boolean)

  function withSelection(current, key, value) {
    if (single) return { [key]: value }

    const next = { ...current, [key]: value }
    const exclusiveWith = groups.find((group) => group.key === key)?.exclusiveWith
    if (value && exclusiveWith) delete next[exclusiveWith]
    return next
  }

  function selectOnDesktop(key, value) {
    onChange(withSelection(values, key, value))
  }

  function selectInSheet(key, value) {
    setDraft((current) => withSelection(current, key, value))
  }

  useEffect(() => {
    function closeSheetOnDesktop() {
      if (dialogRef.current.open && !toggleRef.current.getClientRects().length) {
        dialogRef.current.close()
      }
    }

    window.addEventListener('resize', closeSheetOnDesktop)
    return () => window.removeEventListener('resize', closeSheetOnDesktop)
  }, [])

  function openSheet() {
    setActiveGroup(firstSelectedGroup?.key ?? groups[0].key)
    setDraft(values)
    dialogRef.current.showModal()
  }

  function closeSheet() {
    dialogRef.current.close()
  }

  function applyDraft() {
    onChange(Object.fromEntries(Object.entries(draft).map(([key, value]) => [key, (value ?? '').trim()])))
    closeSheet()
  }

  return (
    <div className={styles.controls}>
      <button
        type="button"
        ref={toggleRef}
        className={firstSelectedGroup ? styles.mobileToggle + ' ' + styles.active : styles.mobileToggle}
        aria-label={firstSelectedGroup ? '필터 열기, 필터 적용 중' : '필터 열기'}
        aria-haspopup="dialog"
        aria-controls={dialogId}
        onClick={openSheet}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 6h5m4 0h9M3 12h12m4 0h2M3 18h5m4 0h9M8 3v6m7 0v6M8 15v6" />
        </svg>
      </button>
      <div className={styles.desktopFilters} role="group" aria-label={single ? '필터는 한 번에 하나만 적용돼요' : '목록 필터'}>
        {groups.map(({ key, label, options, inputLabel }) => options ? (
          <label key={key} className={values[key] ? `${styles.desktopFilter} ${styles.active}` : styles.desktopFilter}>
            <select
              aria-label={label + ' 필터'}
              value={values[key] ?? ''}
              onChange={(event) => selectOnDesktop(key, event.target.value)}
            >
              <option value="">{label}</option>
              {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
        ) : (
          <details key={key} className={values[key] ? styles.description + ' ' + styles.active : styles.description}>
            <summary>{label}</summary>
            <DescriptionFilter
              key={values[key] ?? ''}
              label={inputLabel}
              value={values[key] ?? ''}
              onApply={(value) => selectOnDesktop(key, value)}
            />
          </details>
        ))}
      </div>
      <dialog
        ref={dialogRef}
        id={dialogId}
        className={styles.dialog}
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeSheet()
        }}
      >
        <div className={styles.sheet}>
          <header className={styles.sheetHeader}>
            <h2 id={titleId}>필터</h2>
            <button type="button" aria-label="필터 닫기" onClick={closeSheet}>×</button>
          </header>
          <div className={styles.groups} role="group" aria-label="필터 종류">
            {groups.map(({ key, label }) => (
              <button key={key} type="button" aria-pressed={activeGroup === key} onClick={() => setActiveGroup(key)}>
                {label}
              </button>
            ))}
          </div>
          <div key={activeGroup} className={styles.sheetContent}>
            {currentGroup.options ? (
              <div className={styles.options} role="group" aria-label={currentGroup.label + ' 옵션'}>
                {currentGroup.options.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    data-grade={activeGroup === 'grade' ? value : undefined}
                    aria-pressed={draft[activeGroup] === value}
                    onClick={() => selectInSheet(activeGroup, !single && draft[activeGroup] === value ? '' : value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            ) : (
              <label className={styles.sheetDescription}>
                {currentGroup.inputLabel}
                <input
                  type="text"
                  value={draft[activeGroup] ?? ''}
                  onChange={(event) => selectInSheet(activeGroup, event.target.value)}
                />
              </label>
            )}
          </div>
          <div className={styles.sheetActions}>
            <button
              type="button"
              className={styles.reset}
              aria-label="필터 초기화"
              onClick={() => setDraft({})}
              disabled={!hasDraft}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M21 4v6h-6M3 20v-6h6M4 9a8 8 0 0 1 13-4l4 5M3 14l4 5a8 8 0 0 0 13-4" />
              </svg>
            </button>
            <button type="button" className={styles.apply} onClick={applyDraft}>포토카드 보기</button>
          </div>
        </div>
      </dialog>
    </div>
  )
}
