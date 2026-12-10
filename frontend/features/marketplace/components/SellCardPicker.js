'use client'

import { useEffect, useId, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useMe } from '@/features/auth/hooks/useMe'
import GalleryCard from '@/features/gallery/components/GalleryCard'
import SearchBar from '@/shared/components/SearchBar'
import { queryKeys } from '@/shared/queryKeys'
import SellDialog from './SellDialog'
import SellListingForm from './SellListingForm'
import styles from './SellCardPicker.module.scss'

// 판매 가능한 카드를 검색·필터링하고 선택한 카드의 보유 기록 ID를 기억한다.
export default function SellCardPicker({ items, inventoryNotice, isInventoryUpdating }) {
  const queryClient = useQueryClient()
  const { me } = useMe()
  // 실패 화면에서 재시도를 선택한 경우에만 현재 회원의 직전 입력을 읽는다.
  const [retryResult, setRetryResult] = useState(() => {
    const result = queryClient.getQueryData(queryKeys.listings.registration)
    return result?.retryRequested && result.memberId === me?.id ? result : null
  })
  const [selection, setSelection] = useState(() => retryResult && {
    inventoryId: retryResult.draft.inventoryId,
    card: retryResult.card,
  })
  const [filters, setFilters] = useState({ q: '', grade: '', genre: '' })
  const [areFiltersOpen, setAreFiltersOpen] = useState(false)
  const filtersId = useId()
  const [isSubmitting, setIsSubmitting] = useState(false)

  // 재시도 입력을 한 번만 복원해 이후 새 등록을 시작할 때 가져오지 않게 한다.
  useEffect(function consumeRetryRequest() {
    if (!retryResult || queryClient.getQueryData(queryKeys.listings.registration) !== retryResult) return

    queryClient.setQueryData(queryKeys.listings.registration, { ...retryResult, retryRequested: false })
  }, [queryClient, retryResult])

  // 교환 대기 중인 수량을 제외한 판매 가능 수량을 기준으로 거른다.
  const sellableItems = items.filter((item) => item.availableQuantity > 0)
  // 보유 목록에서 사라진 카드도 입력을 유지해 판매 가능 수량이 0장임을 보여준다.
  const selectedItem = selection && (
    items.find((item) => item.inventoryId === selection.inventoryId)
    ?? { ...selection, availableQuantity: 0 }
  )

  // 카드 선택 버튼을 누르면 선택한 카드의 판매 정보 입력 화면을 연다.
  function handleCardSelect(event) {
    setRetryResult(null)
    setAreFiltersOpen(false)
    setSelection(sellableItems.find((item) => item.inventoryId === event.currentTarget.value))
  }

  // 판매 정보 입력 화면에서 검색과 필터가 유지된 카드 목록으로 돌아간다.
  function handleBackToCards() {
    setRetryResult(null)
    setSelection(null)
  }

  if (selectedItem) {
    return (
      <SellDialog onBack={handleBackToCards} isSubmitting={isSubmitting}>
        {inventoryNotice}
        <SellListingForm
          key={selectedItem.inventoryId}
          item={selectedItem}
          onBack={handleBackToCards}
          initialValues={retryResult?.draft}
          isSubmitting={isSubmitting}
          onSubmittingChange={setIsSubmitting}
          isCheckingInventory={isInventoryUpdating}
          hasInventoryError={Boolean(inventoryNotice)}
        />
      </SellDialog>
    )
  }

  if (sellableItems.length === 0) {
    return (
      <SellDialog>
        {inventoryNotice}
        <p role="status">지금 판매할 수 있는 포토카드가 없어요.</p>
      </SellDialog>
    )
  }

  const keyword = filters.q.trim().toLowerCase()
  const filterFields = [
    { name: 'grade', label: '등급' },
    { name: 'genre', label: '장르' },
  ]

  // 카드 이름에 검색어가 포함되고, 선택한 등급과 장르가 일치하는 카드만 보여준다.
  const matchingItems = sellableItems.filter(({ card }) =>
    card.name.toLowerCase().includes(keyword)
    && (!filters.grade || card.grade === filters.grade)
    && (!filters.genre || card.genre === filters.genre),
  )

  // 바뀐 검색어나 필터만 저장하고 나머지 조건은 유지한다.
  function handleFilterChange(event) {
    const { name, value } = event.currentTarget
    setFilters((previousFilters) => ({ ...previousFilters, [name]: value }))
  }

  const controls = (
    <div className={styles.toolbar} role="group" aria-label="판매 가능한 포토카드 검색 및 필터">
      <button
        type="button"
        className={styles.filterToggle}
        aria-label={filters.grade || filters.genre ? '판매 카드 필터, 적용 중' : '판매 카드 필터'}
        aria-expanded={areFiltersOpen}
        aria-controls={filtersId}
        data-active={Boolean(filters.grade || filters.genre)}
        onClick={() => setAreFiltersOpen((isOpen) => !isOpen)}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M3 6h5m4 0h9M3 12h12m4 0h2M3 18h5m4 0h9M8 3v6m7 0v6M8 15v6" />
        </svg>
      </button>
      <SearchBar
        label="판매할 포토카드 이름 검색"
        className={styles.search}
        name="q"
        value={filters.q}
        onChange={handleFilterChange}
        onFocus={() => setAreFiltersOpen(false)}
      />
      <div id={filtersId} className={styles.filters} data-open={areFiltersOpen}>
        {/* 검색 결과가 바뀌어도 판매 가능한 전체 카드에서 필터 옵션을 가져온다. */}
        {filterFields.map(({ name, label }) => (
          <label key={name} className={styles.filter}>
            <span className={styles.srOnly}>{label}</span>
            <select name={name} value={filters[name]} onChange={handleFilterChange}>
              <option value="">{label}</option>
              {[...new Set(sellableItems.map(({ card }) => card[name]))].map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
            <span className={styles.chevron} aria-hidden="true" />
          </label>
        ))}
      </div>
    </div>
  )

  return (
    <SellDialog controls={controls}>
      {inventoryNotice}
      {matchingItems.length === 0 ? (
        <p role="status">검색 조건에 맞는 포토카드가 없어요.</p>
      ) : (
        <fieldset className={styles.picker}>
          <legend className={styles.srOnly}>판매할 포토카드를 선택해 주세요.</legend>
          <ul className={styles.options}>
            {/* 카드 전체를 판매 정보 입력 화면을 여는 버튼으로 사용한다. */}
            {matchingItems.map((item, index) => (
              <li key={item.inventoryId} className={styles.option}>
                <GalleryCard
                  item={item}
                  imageLoading={index < 2 ? 'eager' : 'lazy'}
                  showAvailableQuantity
                  variant="salePicker"
                  sellerNickname={me?.nickname}
                />
                <button
                  type="button"
                  value={item.inventoryId}
                  aria-label={`${item.card.name}, 판매 가능 ${item.availableQuantity.toLocaleString('ko-KR')}장`}
                  onClick={handleCardSelect}
                />
              </li>
            ))}
          </ul>
        </fieldset>
      )}
    </SellDialog>
  )
}
