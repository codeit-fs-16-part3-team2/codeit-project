'use client'

import { useState } from 'react'
import GalleryCard from '@/features/gallery/components/GalleryCard'
import SearchBar from '@/shared/components/SearchBar'
import SellDialog from './SellDialog'
import SellListingForm from './SellListingForm'
import styles from './SellCardPicker.module.scss'

// 판매 가능한 카드를 검색·필터링하고 선택한 카드의 보유 기록 ID를 기억한다.
export default function SellCardPicker({ items }) {
  const [selectedInventoryId, setSelectedInventoryId] = useState('')
  const [filters, setFilters] = useState({ q: '', grade: '', genre: '' })

  // 교환 대기 중인 수량을 제외한 판매 가능 수량을 기준으로 거른다.
  const sellableItems = items.filter((item) => item.availableQuantity > 0)

  if (sellableItems.length === 0) {
    return (
      <SellDialog>
        <p role="status">지금 판매할 수 있는 포토카드가 없어요.</p>
      </SellDialog>
    )
  }

  const selectedItem = sellableItems.find((item) => item.inventoryId === selectedInventoryId)

  // 카드 선택 버튼을 누르면 선택한 카드의 판매 정보 입력 화면을 연다.
  function handleCardSelect(event) {
    setSelectedInventoryId(event.currentTarget.value)
  }

  // 판매 정보 입력 화면에서 검색과 필터가 유지된 카드 목록으로 돌아간다.
  function handleBackToCards() {
    setSelectedInventoryId('')
  }

  if (selectedItem) {
    return (
      <SellDialog onBack={handleBackToCards}>
        <SellListingForm key={selectedItem.inventoryId} item={selectedItem} onBack={handleBackToCards} />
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

  return (
    <SellDialog>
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
            {/* 카드 전체를 판매 정보 입력 화면을 여는 버튼으로 사용한다. */}
            {matchingItems.map((item, index) => (
              <li key={item.inventoryId} className={styles.option}>
                <GalleryCard
                  item={item}
                  imageLoading={index < 2 ? 'eager' : 'lazy'}
                  showAvailableQuantity
                  showMinimumPrice={false}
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
