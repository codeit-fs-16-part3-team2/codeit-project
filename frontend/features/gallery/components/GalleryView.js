'use client'

import Link from 'next/link'
import ListToolbar from '../../../shared/components/ListToolbar'
import ListFilters from '../../../shared/components/ListFilters'
import { useUrlSearch } from '../../../shared/hooks/useUrlSearch'
import { useMe } from '../../auth/hooks/useMe'
import { useInventory } from '../hooks/useInventory'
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
  const { searchInputProps, searchQuery, searchParams, updateSearchParams, isSearchPending } = useUrlSearch({ resetPageOnSearch: true })
  const { grade, genre, sort } = readInventoryOptions(searchParams)
  const {
    data: summary,
    isError: isSummaryError,
    isFetching: isSummaryFetching,
    refetch: refetchSummary,
  } = useInventorySummary()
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
        sortLabel="보유 카드 정렬"
        sort={sort}
        sortOptions={inventorySortOptions}
        onSortChange={handleSortChange}
        filterFirstOnMobile
      >
        <ListFilters groups={filterGroups} values={{ grade, genre }} onChange={handleFilterChange} />
      </ListToolbar>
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
