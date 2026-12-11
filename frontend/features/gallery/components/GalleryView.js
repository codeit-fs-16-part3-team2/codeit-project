'use client'

import Link from 'next/link'
import { useLayoutEffect, useState } from 'react'
import ListToolbar from '../../../shared/components/ListToolbar'
import ListFilters from '../../../shared/components/ListFilters'
import { useUrlSearch } from '../../../shared/hooks/useUrlSearch'
import { useMe } from '../../auth/hooks/useMe'
import { useInventory, useInventorySuggestions } from '../hooks/useInventory'
import { useInventorySummary } from '../hooks/useInventorySummary'
import { inventoryGrades, inventoryGenres, inventorySortOptions, readInventoryOptions } from '../constants/inventoryOptions'
import GalleryCard from './GalleryCard'
import styles from './GalleryView.module.scss'

const filterGroups = [
  { key: 'grade', label: '등급', options: inventoryGrades.map((value) => ({ value, label: value })) },
  { key: 'genre', label: '장르', options: inventoryGenres.map((value) => ({ value, label: value })) },
]

// 보유 카드 목록과 카드 발행·판매 등록 진입 링크를 보여준다.
export default function GalleryView() {
  const { me } = useMe()
  const {
    searchInputProps, searchQuery, searchParams, updateSearchParams, isKeepingResults,
    suggestionQuery, onSearchSubmit, onSuggestionSelect,
  } = useUrlSearch({ resetPageOnSearch: true })
  const { grade, genre, sort } = readInventoryOptions(searchParams)
  const { data: suggestions, isFetching: isSuggestionsLoading } = useInventorySuggestions({ q: suggestionQuery, grade, genre, sort })
  const [settledData, setSettledData] = useState(null)
  const {
    data: summary,
    isError: isSummaryError,
    isFetching: isSummaryFetching,
    refetch: refetchSummary,
  } = useInventorySummary()
  const pageValue = searchParams.get('page')
  const parsedPage = Number(pageValue)
  const page = /^\d+$/.test(pageValue ?? '') && Number.isSafeInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1
  const { data, isPending, isSuccess, isError, isFetching, isPlaceholderData, refetch } = useInventory({ q: searchQuery, grade, genre, sort, page })
  // 페이지 대기 중에도 숨겨진 응답 대신 마지막으로 표시한 목록을 유지한다.
  const displayedData = isKeepingResults || isPlaceholderData ? settledData : data ?? settledData
  const items = displayedData?.items ?? []
  const totalPages = displayedData ? Math.ceil(displayedData.totalItems / displayedData.pageSize) : 0
  const displayedPage = displayedData?.page ?? page
  const pageGroupStart = Math.floor((displayedPage - 1) / 5) * 5 + 1
  const pageNumbers = Array.from(
    { length: Math.max(0, Math.min(5, totalPages - pageGroupStart + 1)) },
    (_, index) => pageGroupStart + index,
  )
  // 입력 중에는 보관한 빈 결과도 유지하고, 새 결과는 조회 성공 후 확정한다.
  const canShowEmpty = isKeepingResults
    ? Boolean(displayedData)
    : isSuccess && !isFetching && !isPlaceholderData && displayedData === data
  const isPageOutOfRange = canShowEmpty && displayedPage > Math.max(totalPages, 1)
  const isInitialLoading = !displayedData && !isError && (isPending || isKeepingResults || isPlaceholderData)
  const isPageChangeBlocked = isFetching || isPlaceholderData || isKeepingResults || isError || displayedData !== data

  // 화면을 그리기 전에 실제 데이터를 보관하고 임시 페이지 데이터는 제외한다.
  useLayoutEffect(() => {
    if (!isKeepingResults && !isPlaceholderData && data != null) {
      setSettledData(data)
    }
  }, [data, isPlaceholderData, isKeepingResults])

  function handlePageChange(nextPage) {
    if (isPageChangeBlocked || nextPage === page || nextPage < 1 || nextPage > Math.max(totalPages, 1)) return

    updateSearchParams({ page: nextPage === 1 ? null : nextPage })
  }

  function handleFilterChange(nextFilters) {
    updateSearchParams({ grade: nextFilters.grade || null, genre: nextFilters.genre || null, page: null })
  }

  function handleSortChange(nextSort) {
    updateSearchParams({ sort: nextSort, page: null })
  }

  return (
    <main className={styles.page}>
      <div className={styles.heading}>
        <Link href="/marketplace" aria-label="마켓플레이스로 돌아가기" className={styles.backLink}>
          <img src="/marketplace/detail-back.svg" width="24" height="24" alt="" />
        </Link>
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
              <button
                type="button"
                aria-pressed={grade === value}
                onClick={() => handleFilterChange({ grade: grade === value ? '' : value, genre })}
              >
                <span>{value}</span>
                <span>{summary ? `${summary.gradeQuantities[value].toLocaleString('ko-KR')}장` : '—'}</span>
              </button>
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
      <ListToolbar
        label="보유 목록 탐색"
        searchLabel="보유 포토카드 검색"
        searchInputProps={searchInputProps}
        onSearchSubmit={onSearchSubmit}
        searchSuggestionsProps={{ suggestions, isSuggestionsLoading, onSuggestionSelect }}
        sortLabel="보유 카드 정렬"
        sort={sort}
        sortOptions={inventorySortOptions}
        onSortChange={handleSortChange}
        filterFirstOnMobile
      >
        <ListFilters groups={filterGroups} values={{ grade, genre }} onChange={handleFilterChange} />
      </ListToolbar>
      <section aria-label="보유 포토카드 목록" aria-busy={isFetching || isKeepingResults}>
        {isInitialLoading ? (
          <p className={styles.state} role="status">보유 카드를 불러오고 있어요.</p>
        ) : isError && !displayedData ? (
          <div className={styles.state} role="alert">
            <p>보유 카드를 불러오지 못했어요.</p>
            <button type="button" onClick={() => refetch()} disabled={isFetching}>다시 불러오기</button>
          </div>
        ) : (
          <>
            {isError && !isKeepingResults && (
              <div className={styles.refreshError} role="alert">
                <span>{data ? '보유 목록을 새로 불러오지 못했어요.' : '검색 결과를 불러오지 못했어요. 이전 목록을 표시하고 있어요.'}</span>
                <button type="button" onClick={() => refetch()} disabled={isFetching}>다시 불러오기</button>
              </div>
            )}
            {items.length === 0 ? (
              <div className={styles.state}>
                {canShowEmpty ? (isPageOutOfRange ? (
                  <>
                    <p>요청한 페이지에 보유 카드가 없어요.</p>
                    <button type="button" onClick={() => handlePageChange(1)} disabled={isPageChangeBlocked}>첫 페이지로 이동</button>
                  </>
                ) : searchQuery || grade || genre ? (
                  <p>검색 결과가 없습니다.</p>
                ) : (
                  <>
                    <p>아직 보유한 포토카드가 없어요.</p>
                    <Link href="/marketplace">마켓플레이스 둘러보기</Link>
                  </>
                )) : (isPending || isFetching || isPlaceholderData) && (
                  <p role="status">검색 결과를 불러오고 있어요.</p>
                )}
              </div>
            ) : (
              <ul className={styles.grid}>
                {items.map((item, index) => (
                  <li key={item.inventoryId}>
                    <GalleryCard item={item} variant="gallery" imageLoading={index === 0 ? 'eager' : 'lazy'} />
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
