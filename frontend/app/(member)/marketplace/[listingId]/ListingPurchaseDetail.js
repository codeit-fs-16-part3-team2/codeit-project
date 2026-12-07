'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useMe } from '@/features/auth/hooks/useMe'
import { getInventory } from '@/features/gallery/api/inventory'
import { listingConflictCodes, useListingDetail, useListingPurchase } from '@/features/marketplace/hooks/useListingPurchase'
import { ApiError } from '@/shared/api/client'
import { queryKeys } from '@/shared/queryKeys'
import PurchaseQuantity from './PurchaseQuantity'
import PurchaseResult from './PurchaseResult'
import styles from './page.module.scss'

// 카드의 등급과 장르를 표시하고, 둘 다 있을 때 구분선을 넣는다.
function CardTags({ grade, genre }) {
  return (
    <div className={styles.tags}>
      {grade && <span className={styles.grade} data-grade={grade}>{grade}</span>}
      {grade && genre && <span className={styles.tagDivider} aria-hidden="true">|</span>}
      {genre && <span>{genre}</span>}
    </div>
  )
}

// 판매자에게는 내 판매글 안내를, 구매자에게는 판매 상태에 맞는 안내나 구매 폼을 보여준다.
// 구매 조건이 바뀌어 재조회한 경우에는 폼을 유지해 선택한 수량과 안내를 보여준다.
function ListingAction({ listing, ...purchaseProps }) {
  if (listing.isOwner) {
    return <p className={styles.owner}>내 판매글</p>
  }

  if (!purchaseProps.refreshNotice && (listing.status !== 'ACTIVE' || listing.remainingQuantity < 1)) {
    return (
      <p className={styles.unavailable}>
        {listing.status === 'SOLD_OUT' ? '품절된 포토카드예요.' : '현재 구매할 수 없어요.'}
      </p>
    )
  }

  return <PurchaseQuantity listing={listing} {...purchaseProps} />
}

// 판매자가 작성한 교환 희망 조건을 보여준다. 조건이 없으면 영역을 숨긴다.
function ExchangeInfo({ listing }) {
  const { wantedDescription, wantedGrade, wantedGenre } = listing
  if (!wantedDescription && !wantedGrade && !wantedGenre) return null

  return (
    <section className={styles.exchange} aria-labelledby="exchange-title">
      <h2 id="exchange-title">교환 희망 정보</h2>
      <div className={styles.exchangeDetails}>
        {wantedDescription && <p>{wantedDescription}</p>}
        <CardTags grade={wantedGrade} genre={wantedGenre} />
      </div>
      {!listing.isOwner && (
        <button type="button" className={styles.exchangeButton} disabled>포토카드 교환하기</button>
      )}
    </section>
  )
}

// 모바일 뒤로가기 버튼과 데스크톱 마켓플레이스 링크를 보여준다.
function ListingNavigation() {
  return (
    <>
      <nav className={styles.mobileNav} aria-label="판매 상세 탐색">
        <Link href="/marketplace" aria-label="마켓플레이스로 돌아가기">
          <img src="/marketplace/detail-back.svg" alt="" />
        </Link>
        <span>마켓플레이스</span>
      </nav>
      <Link className={styles.breadcrumb} href="/marketplace">마켓플레이스</Link>
    </>
  )
}

// 판매 상세를 조회하고 선택한 구매 수량과 구매 결과 화면을 관리한다.
export default function ListingPurchaseDetail({ listingId }) {
  const queryClient = useQueryClient()
  const listingQuery = useListingDetail(listingId)
  const { me, error: meError, isFetching: isMeFetching, refetch: refetchMe } = useMe()
  const purchase = useListingPurchase(listingId)
  const [result, setResult] = useState(null)
  const [quantity, setQuantity] = useState(1)
  const [refreshNotice, setRefreshNotice] = useState(null)
  const [listingMissing, setListingMissing] = useState(false)
  const listing = listingQuery.data
  const card = listing?.card
  const meKey = queryKeys.me
  const meQuery = queryClient.getQueryCache().find({ queryKey: meKey, exact: true })

  // 요청을 시작한 뒤 로그인 세션이 바뀌었으면 이전 응답을 화면과 캐시에 반영하지 않는다.
  function isCurrentSession() {
    return Boolean(me) &&
      queryClient.getQueryCache().find({ queryKey: meKey, exact: true }) === meQuery &&
      queryClient.getQueryData(meKey)?.id === me.id
  }

  // 갤러리를 첫 페이지부터 조회해 이 카드의 표시 수량을 찾는다.
  async function findInventoryQuantity(cardId) {
    const pageSize = 20
    let page = 1
    while (isCurrentSession()) {
      const params = { sort: 'newest', page, pageSize }
      const inventory = await queryClient.fetchQuery({
        queryKey: queryKeys.inventory.list(params),
        queryFn: ({ signal }) => getInventory(params, { signal }),
      })
      const item = inventory.items.find((entry) => entry.card.id === cardId)
      if (item) return item.visibleQuantity
      if (inventory.items.length === 0 || inventory.page * inventory.pageSize >= inventory.totalItems) return 0
      page += 1
    }
  }

  // 응답이 끊기면 잔액, 갤러리 보유 수량, 판매 잔여 수량을 다시 조회한다.
  // 구매 성공 여부는 구매 API가 반환한 영수증으로 확인한다.
  async function refreshPurchaseStatus() {
    if (!isCurrentSession()) return
    setResult((current) => ({ ...current, recovery: null }))
    void queryClient.invalidateQueries({ queryKey: queryKeys.inventory.all, refetchType: 'none' })

    try {
      const [member, latestListing, visibleQuantity] = await Promise.all([
        refetchMe({ throwOnError: true }),
        listingQuery.refetch({ throwOnError: true }),
        findInventoryQuantity(card.id),
      ])

      if (!isCurrentSession()) return
      setRefreshNotice('다시 구매하기 전에 방금 확인한 잔액과 보유 수량을 확인해 주세요.')
      setResult((current) => ({
        ...current,
        recovery: {
          pointBalance: member.data.pointBalance,
          visibleQuantity,
          remainingQuantity: latestListing.data.remainingQuantity,
        },
      }))
    } catch {
      if (!isCurrentSession()) return
      setResult((current) => ({ ...current, recovery: { error: '현재 잔액과 수량을 불러오지 못했어요.' } }))
    }
  }

  // 구매를 요청하고 결과 화면을 연다. 실패하면 선택한 수량을 유지한다.
  async function handlePurchase(input) {
    if (!isCurrentSession()) return

    try {
      const receipt = await purchase.mutateAsync({ input, isCurrentSession })
      if (!isCurrentSession()) return
      setQuantity(1)
      setRefreshNotice(null)
      setResult({ card, data: receipt })
    } catch (error) {
      if (!isCurrentSession() || error.code === 'AUTH_REQUIRED') return

      // 서버가 처리했는지 알 수 없으면 구매를 다시 보내지 않고 현재 정보를 확인한다.
      if (!(error instanceof ApiError) || error.status >= 500) {
        setResult({ card, quantity: input.quantity, outcome: 'unknown' })
        void refreshPurchaseStatus()
        return
      }

      if (error.code === 'LISTING_NOT_FOUND') setListingMissing(true)
      if (listingConflictCodes.includes(error.code) || error.code === 'INSUFFICIENT_POINTS') {
        setRefreshNotice(error.message)
      }
      setResult({ card, quantity: input.quantity, error })
    }
  }

  const notFound = listingMissing || listingQuery.error?.code === 'LISTING_NOT_FOUND'
  const isRefreshing = listingQuery.isFetching || Boolean(refreshNotice && isMeFetching)
  const isBlocked = isRefreshing || listingQuery.isError || Boolean(refreshNotice && meError)

  return (
    <>
      {result && (
        <PurchaseResult
          card={result.card}
          result={result}
          onClose={() => setResult(null)}
          onRefresh={refreshPurchaseStatus}
        />
      )}
      <main className={styles.page} hidden={Boolean(result)}>
        <ListingNavigation />
        {notFound ? (
          <p className={styles.unavailable} role="alert">판매글을 찾을 수 없어요.</p>
        ) : listingQuery.isPending ? (
          <p className={styles.unavailable} role="status">판매 정보를 불러오고 있어요.</p>
        ) : (
          <>
            {listingQuery.isError && (
              <div className={styles.unavailable} role="alert">
                <p>판매 정보를 불러오지 못했어요.</p>
                <button type="button" onClick={() => listingQuery.refetch()} disabled={listingQuery.isFetching}>
                  다시 불러오기
                </button>
              </div>
            )}
            {listing && (
              <>
                <h1 className={styles.title}>{card.name}</h1>
                <article className={styles.layout}>
                  <div className={styles.photo}>
                    <img
                      src={card.imageUrl}
                      alt={card.name}
                    />
                  </div>
                  <div className={styles.detail}>
                    <div className={styles.metadata}>
                      <CardTags grade={card.grade} genre={card.genre} />
                      <span className={styles.seller}>{listing.sellerNickname}</span>
                    </div>
                    <p className={styles.description}>{card.description}</p>
                    <dl className={styles.metrics}>
                      <div>
                        <dt>가격</dt>
                        <dd><strong>{listing.unitPrice.toLocaleString('ko-KR')} P</strong></dd>
                      </div>
                      <div>
                        <dt>잔여</dt>
                        <dd>
                          <strong aria-label={`판매 잔여 ${listing.remainingQuantity}장`}>{listing.remainingQuantity}</strong>
                          {' / '}
                          <span aria-label={`전체 발행 ${card.issuedQuantity}장`}>{card.issuedQuantity}</span>
                        </dd>
                      </div>
                    </dl>
                    <ListingAction
                      listing={listing}
                      quantity={quantity}
                      setQuantity={setQuantity}
                      buyerPointBalance={me?.pointBalance}
                      refreshNotice={refreshNotice}
                      onPurchase={handlePurchase}
                      isPending={purchase.isPending}
                      isBlocked={isBlocked}
                      isRefreshing={isRefreshing}
                    />
                  </div>
                </article>
                <ExchangeInfo listing={listing} />
                {refreshNotice && meError && (
                  <div className={styles.unavailable} role="alert">
                    <p>현재 잔액을 불러오지 못했어요.</p>
                    <button type="button" onClick={() => refetchMe()} disabled={isMeFetching}>다시 불러오기</button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </main>
    </>
  )
}
