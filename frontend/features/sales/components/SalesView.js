'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import SearchBar from '@/shared/components/SearchBar'
import { useSales } from '../hooks/useSales'
import SalesCard from './SalesCard'
import styles from './SalesView.module.scss'

const PAGE_SIZE = 20

const grades = ['COMMON', 'RARE', 'SUPER RARE', 'LEGENDARY']
const genres = ['앨범', '특전', '팬싸', '시즌그리팅', '팬미팅', '콘서트', 'MD', '콜라보', '팬클럽', '기타']

// 보기 종류마다 서버에 보낼 상태 필터가 다르다.
const viewFilters = {
  all: {},
  notSoldOut: { soldOut: false },
  soldOut: { soldOut: true },
  canceled: { canceled: true },
}

// 내 판매 등록과 내가 보낸 교환 제안을 검색·필터·페이지로 나눠 보여준다.
export default function SalesView() {
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [grade, setGrade] = useState('')
  const [genre, setGenre] = useState('')
  const [method, setMethod] = useState('')
  const [view, setView] = useState('all')
  const [page, setPage] = useState(1)

  const { data, isPending, isError, isFetching, refetch } = useSales({
    q: keyword,
    grade,
    genre,
    method,
    page,
    pageSize: PAGE_SIZE,
    ...viewFilters[view],
  })

  const hasFilter =
    keyword !== '' || grade !== '' || genre !== '' || method !== '' || view !== 'all'
  const totalItems = data ? data.totalItems : 0
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE))

  // 마지막 페이지가 비면 유효한 마지막 페이지로 되돌린다.
  useEffect(() => {
    if (!data) return
    if (page > totalPages) setPage(totalPages)
  }, [data, page, totalPages])

  // 검색 버튼이나 엔터를 누를 때만 조회한다.
  function handleSearch(event) {
    event.preventDefault()
    setKeyword(keywordInput.trim())
    setPage(1)
  }

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>나의 판매 포토카드</h1>

      <form className={styles.searchForm} onSubmit={handleSearch}>
        <SearchBar
          label="내 판매 포토카드 검색"
          className={styles.search}
          value={keywordInput}
          onChange={(event) => setKeywordInput(event.target.value)}
        />
        <button type="submit" className={styles.searchButton}>검색</button>
      </form>

      <div className={styles.filters}>
        <label>
          등급
          <select value={grade} onChange={(event) => { setGrade(event.target.value); setPage(1) }}>
            <option value="">전체</option>
            {grades.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>

        <label>
          장르
          <select value={genre} onChange={(event) => { setGenre(event.target.value); setPage(1) }}>
            <option value="">전체</option>
            {genres.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>

        <label>
          구분
          <select value={method} onChange={(event) => { setMethod(event.target.value); setPage(1) }}>
            <option value="">전체</option>
            <option value="SALE">판매 등록</option>
            <option value="EXCHANGE">교환 제안</option>
          </select>
        </label>

        <label>
          상태
          <select value={view} onChange={(event) => { setView(event.target.value); setPage(1) }}>
            <option value="all">전체</option>
            <option value="notSoldOut">매진 아님</option>
            <option value="soldOut">품절</option>
            <option value="canceled">판매 취소</option>
          </select>
        </label>
      </div>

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
                  {data.items.map((item) => (
                    <li key={item.offerId ?? item.listingId}>
                      <SalesCard item={item} />
                    </li>
                  ))}
                </ul>

                {totalPages > 1 && (
                  <nav className={styles.pagination} aria-label="페이지 이동">
                    <button type="button" onClick={() => setPage(page - 1)} disabled={page <= 1}>이전</button>
                    <span className={styles.pageInfo}>
                      {page} / {totalPages} 페이지 · 총 {totalItems.toLocaleString('ko-KR')}건
                      {isFetching && <span className={styles.fetching}> 불러오는 중…</span>}
                    </span>
                    <button type="button" onClick={() => setPage(page + 1)} disabled={page >= totalPages}>다음</button>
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
