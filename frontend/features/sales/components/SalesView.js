'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useMe } from '@/features/auth/hooks/useMe'
import ListFilters from '@/shared/components/ListFilters'
import ListToolbar from '@/shared/components/ListToolbar'
import { useSales } from '../hooks/useSales'
import { useSalesSummary } from '../hooks/useSalesSummary'
import SalesCard from './SalesCard'
import styles from './SalesView.module.scss'

const PAGE_SIZE = 20

const grades = ['COMMON', 'RARE', 'SUPER RARE', 'LEGENDARY']
const genres = ['앨범', '특전', '팬싸', '시즌그리팅', '팬미팅', '콘서트', 'MD', '콜라보', '팬클럽', '기타']

const filterGroups = [
  { key: 'grade', label: '등급', options: grades.map((value) => ({ value, label: value })) },
  { key: 'genre', label: '장르', options: genres.map((value) => ({ value, label: value })) },
  {
    key: 'status', label: '판매 상태', exclusiveWith: 'soldOut', options: [
      { value: 'ACTIVE', label: '판매 중' },
      { value: 'PENDING', label: '교환 제안 대기 중' },
      { value: 'SOLD_OUT', label: '품절' },
    ],
  },
  {
    key: 'soldOut', label: '매진 여부', exclusiveWith: 'status', options: [
      { value: 'false', label: '판매중' },
      { value: 'true', label: '판매완료' },
    ],
  },
]

const statusFilters = {
  ACTIVE: { method: 'SALE', soldOut: false },
  PENDING: { method: 'EXCHANGE', soldOut: false },
  SOLD_OUT: { soldOut: true },
}

// 내 판매 등록과 내가 보낸 교환 제안을 검색·필터·페이지로 나눠 보여준다.
export default function SalesView() {
  const { me } = useMe()
  const {
    data: summary,
    isError: isSummaryError,
    isFetching: isSummaryFetching,
    refetch: refetchSummary,
  } = useSalesSummary()
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [filters, setFilters] = useState({})
  const [showCanceled, setShowCanceled] = useState(false)
  const [page, setPage] = useState(1)
  const { grade = '', genre = '', status, soldOut } = filters
  const salesFilters = soldOut ? { soldOut: soldOut === 'true' } : statusFilters[status]

  const { data, isPending, isError, isFetching, refetch } = useSales({
    q: keyword,
    grade,
    genre,
    page,
    pageSize: PAGE_SIZE,
    ...(showCanceled ? { method: 'SALE', canceled: true } : salesFilters),
  })

  const hasFilter = Boolean(keyword || grade || genre || status || soldOut || showCanceled)
  const totalItems = data ? data.totalItems : 0
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE))
  const firstPageNumber = Math.min(Math.max(page - 2, 1), Math.max(totalPages - 4, 1))
  const pageNumbers = Array.from({ length: Math.min(5, totalPages) }, (_, index) => firstPageNumber + index)

  // 마지막 페이지가 비면 유효한 마지막 페이지로 되돌린다.
  useEffect(() => {
    if (!data) return
    if (page > totalPages) setPage(totalPages)
  }, [data, page, totalPages])

  function handleFilterChange(nextFilters) {
    setFilters(nextFilters)
    if (nextFilters.status || nextFilters.soldOut) setShowCanceled(false)
    setPage(1)
  }

  function toggleCanceled() {
    setShowCanceled(!showCanceled)
    setFilters({ ...filters, status: '', soldOut: '' })
    setPage(1)
  }

  function handleSearch(event) {
    event.preventDefault()
    setKeyword(keywordInput.trim())
    setPage(1)
  }

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <Link href="/marketplace" className={styles.backLink} aria-label="마켓플레이스로 돌아가기">
          <img src="/marketplace/detail-back.svg" width="24" height="24" alt="" />
        </Link>
        <h1 className={styles.title}>나의 판매 포토카드</h1>
      </header>

      <section className={styles.summary} aria-label="판매 포토카드 현황" aria-busy={isSummaryFetching}>
        <p>
          {me?.nickname ? `${me.nickname}님의 판매 포토카드` : '판매 포토카드'}
          <span className={styles.total}>
            {summary ? ` (${summary.totalQuantity.toLocaleString('ko-KR')}장)` : isSummaryError ? ' (집계 실패)' : ' (집계 중)'}
          </span>
        </p>
        <ul className={styles.grades} aria-label="등급별 판매·교환 대기 장수">
          {grades.map((value) => (
            <li key={value}>
              <button
                type="button"
                data-grade={value}
                aria-pressed={grade === value}
                onClick={() => handleFilterChange({ ...filters, grade: grade === value ? '' : value })}
              >
                <span>{value}</span>
                <span>{summary ? `${(summary.gradeQuantities[value] ?? 0).toLocaleString('ko-KR')}장` : '—'}</span>
              </button>
            </li>
          ))}
        </ul>
        {isSummaryError && (
          <div className={styles.summaryError} role="alert">
            <span>{summary ? '판매 장수를 새로 불러오지 못했어요.' : '판매 장수를 불러오지 못했어요.'}</span>
            <button type="button" onClick={() => refetchSummary()} disabled={isSummaryFetching}>다시 불러오기</button>
          </div>
        )}
      </section>

      <ListToolbar
        label="판매 목록 탐색"
        searchLabel="내 판매 포토카드 검색"
        searchInputProps={{ value: keywordInput, onChange: (event) => setKeywordInput(event.target.value) }}
        onSearchSubmit={handleSearch}
        filterFirstOnMobile
      >
        <ListFilters groups={filterGroups} values={filters} onChange={handleFilterChange} />
      </ListToolbar>

      <button type="button" className={styles.canceledFilter} aria-pressed={showCanceled} onClick={toggleCanceled}>
        판매 취소 내역
      </button>

      <section aria-label="내 판매 목록" aria-busy={isFetching}>
        {isPending ? (
          <p className={styles.state} role="status">판매 목록을 불러오고 있어요.</p>
        ) : isError && !data ? (
          <div className={styles.state} role="alert">
            <p>판매 목록을 불러오지 못했어요.</p>
            <button type="button" onClick={() => refetch()} disabled={isFetching}>다시 불러오기</button>
          </div>
        ) : (
          <>
            {isError && (
              <div className={styles.refreshError} role="alert">
                <span>목록을 새로 불러오지 못했어요. 아래는 이전에 받아둔 내용입니다.</span>
                <button type="button" onClick={() => refetch()} disabled={isFetching}>다시 불러오기</button>
              </div>
            )}

            {data.items.length === 0 ? (
              <div className={styles.state}>
                {hasFilter ? (
                  <p>조건에 맞는 판매 항목이 없어요.</p>
                ) : (
                  <>
                    <p>아직 판매 중인 포토카드가 없어요.</p>
                    <Link href="/my-gallery">마이 갤러리에서 판매하기</Link>
                  </>
                )}
              </div>
            ) : (
              <>
                <ul className={styles.grid}>
                  {data.items.map((item, index) => (
                    <li key={item.offerId ?? item.listingId}>
                      <SalesCard item={item} imageLoading={index === 0 ? 'eager' : 'lazy'} />
                    </li>
                  ))}
                </ul>

                {totalPages > 1 && (
                  <nav className={styles.pagination} aria-label="페이지 이동">
                    <button type="button" aria-label="이전 페이지" onClick={() => setPage(page - 1)} disabled={page <= 1}>‹</button>
                    {pageNumbers.map((number) => (
                      <button
                        key={number}
                        type="button"
                        aria-label={`${number} 페이지`}
                        aria-current={number === page ? 'page' : undefined}
                        onClick={() => setPage(number)}
                      >
                        {number}
                      </button>
                    ))}
                    <button type="button" aria-label="다음 페이지" onClick={() => setPage(page + 1)} disabled={page >= totalPages}>›</button>
                  </nav>
                )}
              </>
            )}
          </>
        )}
      </section>
    </main>
  )
}
