'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { createMockPurchaseApi, mockBuyerStartingBalance } from '../../../../features/marketplace/mocks/purchase'
import PurchaseQuantity from './PurchaseQuantity'
import PurchaseResult from './PurchaseResult'
import styles from './page.module.scss'

function CardTags({ grade, genre }) {
  return (
    <div className={styles.tags}>
      {grade && <span className={styles.grade} data-grade={grade}>{grade}</span>}
      {grade && genre && <span className={styles.tagDivider} aria-hidden="true">|</span>}
      {genre && <span>{genre}</span>}
    </div>
  )
}

const refreshListingCodes = ['PRICE_CHANGED', 'INSUFFICIENT_STOCK', 'LISTING_UNAVAILABLE']

function ListingAction({ listing, buyerPointBalance, refreshNotice, onPurchase, onPurchaseResult }) {
  if (listing.isOwner) {
    return <p className={styles.owner}>내 판매글</p>
  }

  if (!refreshNotice && (listing.status !== 'ACTIVE' || listing.remainingQuantity < 1)) {
    return (
      <p className={styles.unavailable}>
        {listing.status === 'SOLD_OUT' ? '품절된 포토카드예요.' : '현재 구매할 수 없어요.'}
      </p>
    )
  }

  return (
    <PurchaseQuantity
      listing={listing}
      buyerPointBalance={buyerPointBalance}
      refreshNotice={refreshNotice}
      onPurchase={onPurchase}
      onPurchaseResult={onPurchaseResult}
    />
  )
}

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

export default function ListingPurchaseDetail({ initialListing }) {
  const [purchaseApi] = useState(() => createMockPurchaseApi(initialListing))
  const [listing, setListing] = useState(initialListing)
  const [buyerPointBalance, setBuyerPointBalance] = useState(mockBuyerStartingBalance)
  const [result, setResult] = useState(null)
  const [lastPurchaseId, setLastPurchaseId] = useState(null)
  const [refreshNotice, setRefreshNotice] = useState(null)
  const { card } = listing

  async function refreshPurchaseStatus() {
    setResult((current) => ({ ...current, recovery: null }))

    try {
      const [member, inventory, latestListing] = await Promise.all([
        purchaseApi.getMe(),
        purchaseApi.getInventory(),
        purchaseApi.getListing(),
      ])
      const inventoryItem = inventory.data.items.find((item) => item.card.id === latestListing.data.card.id)
      const recovery = {
        pointBalance: member.data.pointBalance,
        visibleQuantity: inventoryItem?.visibleQuantity ?? 0,
        remainingQuantity: latestListing.data.remainingQuantity,
      }

      setBuyerPointBalance(recovery.pointBalance)
      setListing(latestListing.data)
      setRefreshNotice('다시 구매하기 전에 방금 확인한 잔액과 보유 수량을 확인해 주세요.')
      setResult((current) => ({ ...current, recovery }))
    } catch {
      setResult((current) => ({ ...current, recovery: { error: '현재 잔액과 수량을 불러오지 못했어요.' } }))
    }
  }

  async function handlePurchaseResult(response) {
    setResult(response)

    if (response.outcome === 'unknown') {
      await refreshPurchaseStatus()
      return
    }

    if (response.data) {
      const remainingQuantity = response.data.listingRemainingQuantity
      setLastPurchaseId(response.data.id)
      setBuyerPointBalance(response.data.buyerPointBalance)
      setListing((current) => ({
        ...current,
        remainingQuantity,
        status: remainingQuantity === 0 ? 'SOLD_OUT' : current.status,
      }))
      setRefreshNotice(null)
      return
    }

    if (!refreshListingCodes.includes(response.error.code)) return

    const refreshed = await purchaseApi.getListing()
    setListing(refreshed.data)
    setRefreshNotice(response.error.message)
  }

  function returnToDetail() {
    setResult(null)
  }

  return (
    <>
      {result && (
        <PurchaseResult
          card={card}
          result={result}
          onClose={returnToDetail}
          onRefresh={refreshPurchaseStatus}
        />
      )}
      <main className={styles.page} hidden={Boolean(result)}>
        <nav className={styles.mobileNav} aria-label="판매 상세 탐색">
          <Link href="/marketplace" aria-label="마켓플레이스로 돌아가기">
            <img src="/marketplace/detail-back.svg" alt="" />
          </Link>
          <span>마켓플레이스</span>
        </nav>
        <Link className={styles.breadcrumb} href="/marketplace">마켓플레이스</Link>
        <h1 className={styles.title}>{card.name}</h1>
        <article className={styles.layout}>
          <div className={styles.photo}>
            <Image
              src={card.imageUrl}
              alt={card.name}
              fill
              loading="eager"
              sizes="(min-width: 1520px) 960px, (min-width: 1024px) 65vw, (min-width: 744px) 50vw, 100vw"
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
              key={lastPurchaseId ?? listing.id}
              listing={listing}
              buyerPointBalance={buyerPointBalance}
              refreshNotice={refreshNotice}
              onPurchase={purchaseApi.purchase}
              onPurchaseResult={handlePurchaseResult}
            />
          </div>
        </article>
        <ExchangeInfo listing={listing} />
      </main>
    </>
  )
}
