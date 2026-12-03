'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { createMockPurchaseApi, mockBuyerStartingBalance } from '../../../../features/marketplace/mocks/purchase'
import { cancelMockListing, updateMockListing } from '../../../../features/marketplace/mocks/listingDetail'
import {
  closeMockPendingOffers,
  getMockReceivedOffers,
  resolveMockReceivedOffer,
} from '../../../../features/marketplace/mocks/receivedOffers'
import { cancelMockSentOffer, createMockSentOffer } from '../../../../features/marketplace/mocks/sentOffers'
import CardTags from './CardTags'
import ExchangeOfferResult from './ExchangeOfferResult'
import ListingEditDialog from './ListingEditDialog'
import ListingTakeDownDialog from './ListingTakeDownDialog'
import PurchaseQuantity from './PurchaseQuantity'
import PurchaseResult from './PurchaseResult'
import ReceivedOffers from './ReceivedOffers'
import SentOffers from './SentOffers'
import styles from './page.module.scss'

const refreshListingCodes = ['PRICE_CHANGED', 'INSUFFICIENT_STOCK', 'LISTING_UNAVAILABLE']

// 판매 중인 내 카드에 관리 버튼을 배치하고, 판매가 끝났으면 현재 상태를 보여준다.
function SellerActions({ listing, onSave, onTakeDown }) {
  const { status } = listing
  if (status === 'CANCELED') return <p className={styles.unavailable} role="status">취소된 판매글이에요.</p>
  if (status === 'SOLD_OUT') return <p className={styles.unavailable}>품절된 포토카드예요.</p>

  return (
    <div className={styles.sellerActions}>
      <ListingEditDialog listing={listing} onSave={onSave} />
      <ListingTakeDownDialog onTakeDown={onTakeDown} />
    </div>
  )
}

// 구매자에게 현재 판매 상태에 맞춰 구매 폼이나 구매 불가 안내를 보여준다.
function ListingAction({ listing, buyerPointBalance, refreshNotice, onPurchase, onPurchaseResult }) {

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

// 판매자의 상세에서 자신이 작성한 교환 희망 조건만 보여준다.
function SellerExchangeInfo({ listing }) {
  const { wantedDescription, wantedGrade, wantedGenre } = listing
  if (!wantedDescription && !wantedGrade && !wantedGenre) return null

  return (
    <section className={styles.sellerExchange} aria-labelledby="exchange-title">
      <h2 id="exchange-title">교환 희망 정보</h2>
      {(wantedGrade || wantedGenre) && <CardTags grade={wantedGrade} genre={wantedGenre} />}
      {wantedDescription && <p>{wantedDescription}</p>}
    </section>
  )
}

// 판매 상세와 구매 결과를 같은 주소에서 보여주고, 응답에 따라 판매 정보와 잔액을 갱신한다.
export default function ListingPurchaseDetail({ initialListing }) {
  const [purchaseApi] = useState(() => createMockPurchaseApi(initialListing))
  const [listing, setListing] = useState(initialListing)
  const [offers, setOffers] = useState(() => getMockReceivedOffers(initialListing).data.items)
  const [buyerPointBalance, setBuyerPointBalance] = useState(mockBuyerStartingBalance)
  const [result, setResult] = useState(null)
  const [exchangeResult, setExchangeResult] = useState(null)
  const [lastPurchaseId, setLastPurchaseId] = useState(null)
  const [refreshNotice, setRefreshNotice] = useState(null)
  const { card } = listing

  // 수정 응답의 판매 정보를 상세에 반영하고, 모달에도 성공 또는 실패 결과를 전달한다.
  function handleSaveListing(changes) {
    const response = updateMockListing(listing, changes)
    if (!response.data) return response

    setListing(response.data)
    if (response.data.status !== 'ACTIVE') {
      setOffers(closeMockPendingOffers(offers, response.data))
    }
    return response
  }

  // 판매 취소 응답을 상세에 반영하고 아직 대기 중인 교환 제안도 함께 종료한다.
  function handleTakeDownListing() {
    const response = cancelMockListing(listing)
    if (response.error) return response

    setListing(response.data)
    setOffers(closeMockPendingOffers(offers, response.data))
    return response
  }

  // 판매자 확인창에서 승인·거절한 결과와 판매 잔여 수량을 상세에 반영한다.
  function handleResolveOffer(offerId, action) {
    const response = resolveMockReceivedOffer(listing, offers, offerId, action)
    if (response.error) return response

    setListing(response.data.listing)
    setOffers(response.data.items)
    return response
  }

  // 제안 생성 응답을 받은 뒤 내 제안 목록 맨 앞에 추가한다.
  function handleProposeOffer(input) {
    const response = createMockSentOffer(listing, offers, input)
    if (response.error) return response

    setOffers([response.data, ...offers])
    return response
  }

  // 서버가 돌려준 취소 상태로 목록의 해당 제안을 바꾼다.
  function handleCancelSentOffer(offerId) {
    const response = cancelMockSentOffer(listing, offers, offerId)
    if (response.error) return response

    setOffers(offers.map((offer) => offer.id === offerId ? response.data : offer))
    return response
  }

  // 구매 결과나 재조회에서 품절이 확인되면 대기 제안도 종료한다.
  function refreshBuyerListing(latestListing) {
    setListing(latestListing)
    if (latestListing.status !== 'ACTIVE') {
      setOffers((current) => closeMockPendingOffers(current, latestListing))
    }
  }

  // 구매 응답이 끊기면 현재 잔액, 보유 수량, 판매 상태를 다시 조회한다.
  // 조회 값은 다른 거래로도 바뀔 수 있으므로 이번 구매의 성공 여부는 확정하지 않는다.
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
      refreshBuyerListing(latestListing.data)
      setRefreshNotice('다시 구매하기 전에 방금 확인한 잔액과 보유 수량을 확인해 주세요.')
      setResult((current) => ({ ...current, recovery }))
    } catch {
      setResult((current) => ({ ...current, recovery: { error: '현재 잔액과 수량을 불러오지 못했어요.' } }))
    }
  }

  // 구매 결과를 먼저 표시하고, 성공이면 잔액과 재고를 반영한다. 가격이나 재고가 바뀌었으면 판매 정보를 다시 읽는다.
  async function handlePurchaseResult(response) {
    setResult(response)

    if (response.outcome === 'unknown') {
      await refreshPurchaseStatus()
      return
    }

    if (response.data) {
      const remainingQuantity = response.data.listingRemainingQuantity
      // 성공한 주문 ID로 구매 폼의 key를 바꿔 다음 구매 수량을 기본값 1장으로 되돌린다.
      setLastPurchaseId(response.data.id)
      setBuyerPointBalance(response.data.buyerPointBalance)
      refreshBuyerListing({
        ...listing,
        remainingQuantity,
        status: remainingQuantity === 0 ? 'SOLD_OUT' : listing.status,
      })
      setRefreshNotice(null)
      return
    }

    if (!refreshListingCodes.includes(response.error.code)) return

    const refreshed = await purchaseApi.getListing()
    refreshBuyerListing(refreshed.data)
    setRefreshNotice(response.error.message)
  }

  // 교환 결과 화면을 닫고 보낸 제안을 확인할 수 있는 상세로 돌아간다.
  function closeExchangeResult() {
    setExchangeResult(null)
  }

  // 결과를 닫고 상세 화면으로 돌아간다. 상세 화면을 숨겨 두는 동안에도 실패 전 선택한 수량은 유지된다.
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
      {exchangeResult && <ExchangeOfferResult result={exchangeResult} onClose={closeExchangeResult} />}
      <main className={styles.page} hidden={Boolean(result || exchangeResult)}>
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
            {listing.isOwner ? (
              <>
                <SellerExchangeInfo listing={listing} />
                <SellerActions
                  listing={listing}
                  onSave={handleSaveListing}
                  onTakeDown={handleTakeDownListing}
                />
              </>
            ) : (
              <ListingAction
                key={lastPurchaseId ?? listing.id}
                listing={listing}
                buyerPointBalance={buyerPointBalance}
                refreshNotice={refreshNotice}
                onPurchase={purchaseApi.purchase}
                onPurchaseResult={handlePurchaseResult}
              />
            )}
          </div>
        </article>
        {listing.isOwner
          ? <ReceivedOffers offers={offers} onResolve={handleResolveOffer} />
          : (
            <SentOffers
              listing={listing}
              offers={offers}
              onPropose={handleProposeOffer}
              onCancel={handleCancelSentOffer}
              onResult={setExchangeResult}
            />
          )}
      </main>
    </>
  )
}
