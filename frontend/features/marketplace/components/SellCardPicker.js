'use client'

import { useState } from 'react'
import GalleryCard from '@/features/gallery/components/GalleryCard'
import SearchBar from '@/shared/components/SearchBar'
import styles from './SellCardPicker.module.scss'

// 판매 가능한 카드를 검색·필터링하고 선택한 카드의 보유 기록 ID를 기억한다.
export default function SellCardPicker({ items }) {
  const [selectedInventoryId, setSelectedInventoryId] = useState('')
  const [filters, setFilters] = useState({ q: '', grade: '', genre: '' })

  // 교환 대기 중인 수량을 제외한 판매 가능 수량을 기준으로 거른다.
  const sellableItems = items.filter((item) => item.availableQuantity > 0)

  if (sellableItems.length === 0) {
    return <p role="status">지금 판매할 수 있는 포토카드가 없어요.</p>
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

  // 방금 고른 카드의 보유 기록 ID를 저장해 선택 상태를 바꾼다.
  function handleCardChange(event) {
    setSelectedInventoryId(event.target.value)
  }

  return (
    <>
      <div className={styles.toolbar} role="group" aria-label="판매 가능한 포토카드 검색 및 필터">
        <SearchBar
          label="판매할 포토카드 이름 검색"
          className={styles.search}
          name="q"
          value={filters.q}
          onChange={handleFilterChange}
        />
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
      {matchingItems.length === 0 ? (
        <p role="status">검색 조건에 맞는 포토카드가 없어요.</p>
      ) : (
        <fieldset className={styles.picker}>
          <legend className={styles.srOnly}>판매할 포토카드를 선택해 주세요.</legend>
          <ul className={styles.options}>
            {/* 각 보유 기록을 한 번에 하나만 선택할 수 있는 항목으로 표시한다. */}
            {matchingItems.map((item, index) => (
              <li key={item.inventoryId} className={styles.option}>
                <GalleryCard
                  item={item}
                  imageLoading={index < 2 ? 'eager' : 'lazy'}
                  showAvailableQuantity
                  showMinimumPrice={false}
                />
                <input
                  type="radio"
                  name="sell-inventory"
                  value={item.inventoryId}
                  aria-label={`${item.card.name}, 판매 가능 ${item.availableQuantity.toLocaleString('ko-KR')}장`}
                  checked={selectedInventoryId === item.inventoryId}
                  onChange={handleCardChange}
                />
              </li>
            ))}
          </ul>
        </fieldset>
      )}
    </>
  )
}
