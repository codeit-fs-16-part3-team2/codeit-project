'use client'

import Link from 'next/link'
import { useId, useState } from 'react'
import SearchBar from '../../../shared/components/SearchBar'
import { useUrlSearch } from '../../../shared/hooks/useUrlSearch'
import { useMe } from '../../auth/hooks/useMe'
import { useInventory } from '../hooks/useInventory'
import { useInventorySummary } from '../hooks/useInventorySummary'
import { inventoryGrades, inventoryGenres, inventorySortOptions, readInventoryOptions } from '../constants/inventoryOptions'
import GalleryCard from './GalleryCard'
import styles from './GalleryView.module.scss'

// 보유 카드 목록과 카드 발행·판매 등록 진입 링크를 보여준다.
export default function GalleryView() {
  const { searchInputProps, searchQuery, searchParams, updateSearchParams, isSearchPending } = useUrlSearch({ resetPageOnSearch: true })
  const { grade, genre, sort } = readInventoryOptions(searchParams)
  const { me } = useMe()
  const {
    data: summary,
    isError: isSummaryError,
    isFetching: isSummaryFetching,
    refetch: refetchSummary,
  } = useInventorySummary()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const filtersId = useId()
  const pageValue = searchParams.get('page')
  const parsedPage = Number(pageValue)
  const page = /^\d+$/.test(pageValue ?? '') && Number.isSafeInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1
  const { data, isPending, isError, isFetching, isPlaceholderData, refetch } = useInventory({ q: searchQuery, grade, genre, sort, page })
  const totalPages = data ? Math.ceil(data.totalItems / data.pageSize) : 0
  const displayedPage = data?.page ?? page
  const pageGroupStart = Math.floor((displayedPage - 1) / 5) * 5 + 1
  const pageNumbers = Array.from(
    { length: Math.max(0, Math.min(5, totalPages - pageGroupStart + 1)) },
    (_, index) => pageGroupStart + index,
  )
  const isPageOutOfRange = Boolean(data) && !isPlaceholderData && page > Math.max(totalPages, 1)
  const isPageChangeBlocked = isFetching || isPlaceholderData || isSearchPending

  function handlePageChange(nextPage) {
    if (isPageChangeBlocked || nextPage === page || nextPage < 1 || nextPage > Math.max(totalPages, 1)) return

    updateSearchParams({ page: nextPage === 1 ? null : nextPage })
  }

  function handleFilterChange(name, value) {
    updateSearchParams({ [name]: value || null, page: null })
  }

  function handleSortChange(event) {
    updateSearchParams({ sort: event.target.value, page: null })
  }

  function clearFilters() {
    updateSearchParams({ grade: null, genre: null, page: null })
  }

  return (
    <main className={styles.page}>
      <div className={styles.heading}>
        <h1 className={styles.title}>마이갤러리</h1>
        <Link href="/marketplace/sell" className={styles.sellAction}>나의 포토카드 판매하기</Link>
        <Link href="/my-gallery/create" className={styles.primaryAction}>포토카드 생성하기</Link>
      </div>
      <section className={styles.summary} aria-label="보유 포토카드 현황" aria-busy={isSummaryFetching}>
        <p>
          {me ? `${me.nickname}님이 보유한 포토카드` : '보유한 포토카드'}
          <span className={styles.total}>
            {summary ? ` (${summary.totalQuantity.toLocaleString('ko-KR')}장)` : isSummaryError ? ' (집계 실패)' : ' (집계 중)'}
          </span>
        </p>
        <ul className={styles.grades} aria-label="등급별 보유 장수">
          {inventoryGrades.map((value, index) => (
            <li key={value} className={[styles.common, styles.rare, styles.superRare, styles.legendary][index]}>
              <span>{value}</span>
              <span>{summary ? `${summary.gradeQuantities[value].toLocaleString('ko-KR')}장` : '—'}</span>
            </li>
          ))}
        </ul>
        {isSummaryError && (
          <div className={styles.summaryError} role="alert">
            <span>{summary ? '보유 장수를 새로 불러오지 못했어요.' : '보유 장수를 불러오지 못했어요.'}</span>
            <button type="button" onClick={() => refetchSummary()} disabled={isSummaryFetching}>다시 불러오기</button>
          </div>
        )}
      </section>
      <div className={styles.toolbar} aria-label="보유 목록 탐색">
        <SearchBar
          label="보유 포토카드 검색"
          className={styles.search}
          {...searchInputProps}
        />
        <div className={styles.filterControls}>
          <button
            type="button"
            className={`${styles.mobileFilter} ${grade || genre ? styles.activeFilter : ''}`}
            aria-label={`보유 카드 필터 ${filtersOpen ? '닫기' : '열기'}${grade || genre ? ', 필터 적용 중' : ''}`}
            aria-expanded={filtersOpen}
            aria-controls={filtersId}
            onClick={() => setFiltersOpen((open) => !open)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18M8 3v6m8 0v6M8 15v6" /></svg>
          </button>
          <div id={filtersId} className={`${styles.filters} ${filtersOpen ? styles.filtersOpen : ''}`}>
            <label className={grade ? styles.activeFilter : ''}>
              <span className={styles.srOnly}>보유 카드 등급 필터</span>
              <select value={grade ?? ''} onChange={(event) => handleFilterChange('grade', event.target.value)}>
                <option value="">등급 전체</option>
                {inventoryGrades.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className={genre ? styles.activeFilter : ''}>
              <span className={styles.srOnly}>보유 카드 장르 필터</span>
              <select value={genre ?? ''} onChange={(event) => handleFilterChange('genre', event.target.value)}>
                <option value="">장르 전체</option>
                {inventoryGenres.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            {(grade || genre) && <button type="button" className={styles.filterClear} onClick={clearFilters}>필터 해제</button>}
          </div>
        </div>
        <label className={styles.sort}>
          <span className={styles.srOnly}>보유 카드 정렬</span>
          <select value={sort} onChange={handleSortChange}>
            {inventorySortOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      </div>
      <section aria-label="보유 포토카드 목록" aria-busy={isFetching || isSearchPending}>
        {isPending ? (
          <p className={styles.state} role="status">보유 카드를 불러오고 있어요.</p>
        ) : isError && !data ? (
          <div className={styles.state} role="alert">
            <p>보유 카드를 불러오지 못했어요.</p>
            <button type="button" onClick={() => refetch()} disabled={isFetching}>다시 불러오기</button>
          </div>
        ) : (
          <>
            {isError && (
              <div className={styles.refreshError} role="alert">
                <span>보유 목록을 새로 불러오지 못했어요.</span>
                <button type="button" onClick={() => refetch()} disabled={isFetching}>다시 불러오기</button>
              </div>
            )}
            {data.items.length === 0 ? (
              <div className={styles.state}>
                {isPageOutOfRange ? (
                  <>
                    <p>요청한 페이지에 보유 카드가 없어요.</p>
                    <button type="button" onClick={() => handlePageChange(1)} disabled={isPageChangeBlocked}>첫 페이지로 이동</button>
                  </>
                ) : searchQuery || grade || genre ? (
                  <p>검색 결과가 없어요.</p>
                ) : (
                  <>
                    <p>아직 보유한 포토카드가 없어요.</p>
                    <Link href="/marketplace">마켓플레이스 둘러보기</Link>
                  </>
                )}
              </div>
            ) : (
              <ul className={styles.grid}>
                {data.items.map((item, index) => (
                  <li key={item.inventoryId}>
                    <GalleryCard item={item} imageLoading={index === 0 ? 'eager' : 'lazy'} />
                  </li>
                ))}
              </ul>
            )}
            {totalPages > 0 && !isPageOutOfRange && (
              <nav className={styles.pagination} aria-label="갤러리 페이지 이동">
                <button
                  type="button"
                  aria-label="이전 페이지"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={isPageChangeBlocked || page <= 1}
                >‹</button>
                {pageNumbers.map((pageNumber) => (
                  <button
                    key={pageNumber}
                    type="button"
                    aria-label={`${pageNumber}페이지${pageNumber === displayedPage ? ', 현재 페이지' : ''}`}
                    aria-current={pageNumber === displayedPage ? 'page' : undefined}
                    onClick={() => handlePageChange(pageNumber)}
                    disabled={isPageChangeBlocked || pageNumber === displayedPage}
                  >{pageNumber}</button>
                ))}
                <button
                  type="button"
                  aria-label="다음 페이지"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={isPageChangeBlocked || page >= totalPages}
                >›</button>
              </nav>
            )}
          </>
        )}
      </section>
    </main>
  )
}
