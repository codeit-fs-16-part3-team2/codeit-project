'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import SearchBar from '../../../shared/components/SearchBar'
import { useUrlSearch } from '../../../shared/hooks/useUrlSearch'
import { useListings } from '../hooks/useListings'
import { listingSortOptions, readListingOptions } from '../constants/listingOptions'
import ListingCard from './ListingCard'
import MarketplaceFilters from './MarketplaceFilters'
import styles from './MarketplaceView.module.scss'

export default function MarketplaceView() {
  const { searchInputProps, searchQuery, isSearchPending, searchParams, updateSearchParams } = useUrlSearch()
  const { filterBy, filterValue, sort } = readListingOptions(searchParams)
  const previousSearchQuery = useRef(searchQuery)
  const sentinelRef = useRef(null)
  const [settledData, setSettledData] = useState(null)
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
  } = useListings({ q: searchQuery, filterBy, filterValue, sort })
  // 캐시는 검색 조건별로 유지하고, 화면에는 마지막으로 확정된 목록을 남긴다.
  // 새 글자를 입력하는 중에 이전 검색어의 응답이 도착해도 화면을 바꾸지 않는다.
  const displayedData = isSearchPending ? settledData : data ?? settledData
  const listings = displayedData?.pages.flatMap((page) => page.items) ?? []
  const isUpdatingResults = isSearchPending || (isFetching && !isFetchingNextPage)
  const isInitialLoading = !displayedData && (isPending || isSearchPending)
  const canFetchNextPage = !isSearchPending && !isError && Boolean(data) && displayedData === data
  const canShowEmpty = Boolean(data) && !isUpdatingResults && !isError

  useEffect(() => {
    if (data && !isSearchPending && !isError) {
      setSettledData(data)
    }
  }, [data, isSearchPending, isError])

  useEffect(() => {
    if (previousSearchQuery.current === searchQuery) return
    previousSearchQuery.current = searchQuery

    // 입력 중에는 위치를 유지하고, URL에 검색어가 반영되면 새 목록의 맨 위로 이동한다.
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [searchQuery])

  useEffect(() => {
    const target = sentinelRef.current
    if (!target) return

    let active = true
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (active && entry.isIntersecting && canFetchNextPage && hasNextPage && !isFetching && !isFetchNextPageError) {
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
  }, [searchQuery, filterBy, filterValue, sort, canFetchNextPage, hasNextPage, isFetching, isFetchNextPageError, fetchNextPage])

  function handleFilterChange(nextFilterBy, nextFilterValue) {
    updateSearchParams({
      filterBy: nextFilterValue ? nextFilterBy : null,
      filterValue: nextFilterValue || null,
      cursor: null,
    })
  }

  function handleSortChange(event) {
    updateSearchParams({ sort: event.target.value, cursor: null })
  }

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
        <MarketplaceFilters filterBy={filterBy} filterValue={filterValue} onFilterChange={handleFilterChange} />
        <label className={styles.sort}>
          <span className={styles.srOnly}>판매 목록 정렬</span>
          <select value={sort} onChange={handleSortChange}>
            {listingSortOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      </div>
      <section aria-label="판매 포토카드" aria-busy={isFetching || isSearchPending}>
        {isInitialLoading ? (
          <p className={styles.state} role="status">포토카드를 불러오고 있어요.</p>
        ) : isError && !displayedData ? (
          <div className={styles.state} role="alert">
            <p>판매 목록을 불러오지 못했어요.</p>
            <button type="button" onClick={() => refetch()} disabled={isFetching}>다시 불러오기</button>
          </div>
        ) : (
          <>
            {isError && !isFetchNextPageError && !isSearchPending && (
              <div className={styles.refreshError} role="alert">
                <span>{data ? '목록을 새로 불러오지 못했어요.' : '검색 결과를 불러오지 못했어요. 이전 목록을 표시하고 있어요.'}</span>
                <button type="button" onClick={() => refetch()} disabled={isFetching}>다시 불러오기</button>
              </div>
            )}
            {listings.length === 0 ? (
              <div className={styles.state}>
                {canShowEmpty && (searchQuery || filterBy ? (
                  <p>검색 결과가 없어요.</p>
                ) : (
                  <>
                    <p>아직 등록된 포토카드가 없어요.</p>
                    <p>보유한 포토카드를 판매해 보세요.</p>
                  </>
                ))}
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
            {isFetchingNextPage && !isSearchPending && (
              <p className={styles.state} role="status">포토카드를 더 불러오고 있어요.</p>
            )}
            {isFetchNextPageError && !isSearchPending && (
              <div className={styles.refreshError} role="alert">
                <span>다음 포토카드를 불러오지 못했어요.</span>
                <button
                  type="button"
                  onClick={() => {
                    if (!isFetching && !isSearchPending && displayedData === data) {
                      fetchNextPage({ cancelRefetch: false })
                    }
                  }}
                  disabled={isFetching || isSearchPending || displayedData !== data}
                >
                  다시 불러오기
                </button>
              </div>
            )}
            {hasNextPage && canFetchNextPage && <div ref={sentinelRef} aria-hidden="true" />}
          </>
        )}
      </section>
    </main>
  )
}
