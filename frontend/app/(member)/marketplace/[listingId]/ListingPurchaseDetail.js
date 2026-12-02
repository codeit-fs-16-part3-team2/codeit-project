'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { mockBuyerStartingBalance } from '../../../../features/marketplace/mocks/purchase'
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

function ListingAction({ listing, buyerPointBalance, onPurchaseResult }) {
  if (listing.isOwner) {
    return <p className={styles.owner}>내 판매글</p>
  }

  if (listing.status !== 'ACTIVE' || listing.remainingQuantity < 1) {
    return <p>현재 구매할 수 없어요.</p>
  }

  return (
    <PurchaseQuantity
      listing={listing}
      buyerPointBalance={buyerPointBalance}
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
  const [result, setResult] = useState(null)
  const [lastPurchase, setLastPurchase] = useState(null)
  const remainingQuantity = lastPurchase?.listingRemainingQuantity ?? initialListing.remainingQuantity
  const buyerPointBalance = lastPurchase?.buyerPointBalance ?? mockBuyerStartingBalance
  const listing = { ...initialListing, remainingQuantity }
  const { card } = listing

  function handlePurchaseResult(response) {
    if (response.data) setLastPurchase(response.data)

    setResult(response)
  }

  function returnToDetail() {
    setResult(null)
  }

  return (
    <>
      {result && <PurchaseResult card={card} result={result} onClose={returnToDetail} />}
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
              key={lastPurchase?.id ?? listing.id}
              listing={listing}
              buyerPointBalance={buyerPointBalance}
              onPurchaseResult={handlePurchaseResult}
            />
          </div>
        </article>
        <ExchangeInfo listing={listing} />
      </main>
    </>
  )
}
