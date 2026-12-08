'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import SearchBar from '../../../shared/components/SearchBar'
import { useUrlSearch } from '../../../shared/hooks/useUrlSearch'
import { useListings } from '../hooks/useListings'
import ListingCard from './ListingCard'
import styles from './MarketplaceView.module.scss'

export default function MarketplaceView() {
  const { searchInputProps, searchQuery } = useUrlSearch()
  const sentinelRef = useRef(null)
  const {
    data,
    isPending,
    isError,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useListings({ q: searchQuery })
  const listings = data?.pages.flatMap((page) => page.items) ?? []

  useEffect(() => {
    const target = sentinelRef.current
    if (!target) return

    let active = true
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (active && entry.isIntersecting && hasNextPage && !isFetching && !isFetchNextPageError) {
          fetchNextPage({ cancelRefetch: false })
        }
      },
      { rootMargin: '0px', threshold: 0 },
    )

    observer.observe(target)

    return () => {
      active = false
      observer.disconnect()
    }
  }, [searchQuery, hasNextPage, isFetching, isFetchNextPageError, fetchNextPage])

  return (
    <main className={styles.page}>
      <div className={styles.heading}>
        <h1 className={styles.title}>마켓플레이스</h1>
        <Link href="/marketplace/sell" className={styles.primaryAction}>나의 포토카드 판매하기</Link>
      </div>
      <div className={styles.toolbar} aria-label="판매 목록 탐색">
        <SearchBar
          label="포토카드 검색"
          size="large"
          className={styles.search}
          {...searchInputProps}
        />
        <div className={styles.filters}>
          {['등급', '장르', '매진 여부'].map((label) => (
            <button key={label} type="button" disabled>{label}<span className={styles.chevron} aria-hidden="true" /></button>
          ))}
        </div>
        <button type="button" className={styles.mobileFilter} aria-label="필터 (준비 중)" disabled>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18M8 3v6m8 0v6M8 15v6" /></svg>
        </button>
        <label className={styles.sort}>
          <span className={styles.srOnly}>판매 목록 정렬 (준비 중)</span>
          <select disabled defaultValue="newest"><option value="newest">최신순</option></select>
        </label>
      </div>
      <section aria-label="판매 포토카드" aria-busy={isFetching}>
        {isPending ? (
          <p className={styles.state} role="status">포토카드를 불러오고 있어요.</p>
        ) : isError && !data ? (
          <div className={styles.state} role="alert">
            <p>판매 목록을 불러오지 못했어요.</p>
            <button type="button" onClick={() => refetch()} disabled={isFetching}>다시 불러오기</button>
          </div>
        ) : (
          <>
            {isError && !isFetchNextPageError && (
              <div className={styles.refreshError} role="alert">
                <span>목록을 새로 불러오지 못했어요.</span>
                <button type="button" onClick={() => refetch()} disabled={isFetching}>다시 불러오기</button>
              </div>
            )}
            {listings.length === 0 ? (
              <div className={styles.state}>
                {searchQuery ? (
                  <p>검색 결과가 없어요.</p>
                ) : (
                  <>
                    <p>아직 등록된 포토카드가 없어요.</p>
                    <p>보유한 포토카드를 판매해 보세요.</p>
                  </>
                )}
              </div>
            ) : (
              <ul className={styles.grid}>
                {listings.map((listing, index) => (
                  <li key={listing.id}>
                    <ListingCard listing={listing} imageLoading={index === 0 ? 'eager' : 'lazy'} />
                  </li>
                ))}
              </ul>
            )}
            {isFetchingNextPage && (
              <p className={styles.state} role="status">포토카드를 더 불러오고 있어요.</p>
            )}
            {isFetchNextPageError && (
              <div className={styles.refreshError} role="alert">
                <span>다음 포토카드를 불러오지 못했어요.</span>
                <button
                  type="button"
                  onClick={() => fetchNextPage({ cancelRefetch: false })}
                  disabled={isFetching}
                >
                  다시 불러오기
                </button>
              </div>
            )}
            {hasNextPage && <div ref={sentinelRef} aria-hidden="true" />}
          </>
        )}
      </section>
    </main>
  )
}
