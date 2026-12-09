'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useMe } from '@/features/auth/hooks/useMe'
import { getInventory } from '@/features/gallery/api/inventory'
import { useListingCancel } from '@/features/marketplace/hooks/useListingCancel'
import { useListingUpdate } from '@/features/marketplace/hooks/useListingUpdate'
import { listingConflictCodes, useListingDetail, useListingPurchase } from '@/features/marketplace/hooks/useListingPurchase'
import { ApiError } from '@/shared/api/client'
import { queryKeys } from '@/shared/queryKeys'
import { cancelMockListing, getMockListingDetail, updateMockListing } from '@/features/marketplace/mocks/listingDetail'
import { createMockPurchaseApi, mockBuyerStartingBalance } from '@/features/marketplace/mocks/purchase'
import { closeMockPendingOffers, getMockReceivedOffers, resolveMockReceivedOffer } from '@/features/marketplace/mocks/receivedOffers'
import { cancelMockSentOffer, createMockSentOffer, getMockOfferInventory } from '@/features/marketplace/mocks/sentOffers'
import ApiReceivedOffers from './ApiReceivedOffers'
import ApiSentOffers from './ApiSentOffers'
import CardTags from './CardTags'
import ExchangeOfferResult from './ExchangeOfferResult'
import ListingEditDialog from './ListingEditDialog'
import ListingTakeDownDialog from './ListingTakeDownDialog'
import ReceivedOffers from './ReceivedOffers'
import SentOffers from './SentOffers'
import PurchaseQuantity from './PurchaseQuantity'
import PurchaseResult from './PurchaseResult'
import styles from './page.module.scss'

// 판매 중인 내 카드에 관리 버튼을 배치하고, 판매가 끝났으면 현재 상태를 보여준다.
function SellerActions({ listing, onSave, onTakeDown, canEditQuantity = false }) {
  const { status } = listing
  if (status === 'CANCELED') return <p className={styles.unavailable} role="status">취소된 판매글이에요.</p>
  if (status === 'SOLD_OUT') return <p className={styles.unavailable}>품절된 포토카드예요.</p>

  return (
    <div className={styles.sellerActions}>
      <ListingEditDialog listing={listing} onSave={onSave} canEditQuantity={canEditQuantity} />
      <ListingTakeDownDialog onTakeDown={onTakeDown} />
    </div>
  )
}

// 구매자에게 판매 상태에 맞는 안내나 구매 폼을 보여준다.
// 구매 조건이 바뀌어 재조회한 경우에는 폼을 유지해 선택한 수량과 안내를 보여준다.
function ListingAction({ listing, ...purchaseProps }) {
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

// 판매 카드의 사진과 현재 가격·수량을 보여주고 역할에 맞는 버튼을 배치한다.
function ListingDetails({ listing, children }) {
  const { card } = listing
  return (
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
          {children}
        </div>
      </article>
    </>
  )
}

// 판매글을 열 수 없을 때 상세 대신 안내를 표시한다.
function ListingNotFound() {
  return <p className={styles.unavailable} role="alert">판매글을 찾을 수 없어요.</p>
}

// 판매 상세를 조회하고 선택한 구매 수량과 구매 결과 화면을 관리한다.
function ApiListingDetail({ listingId }) {
  const queryClient = useQueryClient()
  const listingQuery = useListingDetail(listingId)
  const { me, error: meError, isFetching: isMeFetching, refetch: refetchMe } = useMe()
  const purchase = useListingPurchase(listingId)
  const update = useListingUpdate(listingId)
  const takeDown = useListingCancel(listingId)
  const [result, setResult] = useState(null)
  const [exchangeResult, setExchangeResult] = useState(null)
  const [quantity, setQuantity] = useState(1)
  const [refreshNotice, setRefreshNotice] = useState(null)
  const [listingMissing, setListingMissing] = useState(false)
  // 판매 상세와 잔액은 조회 Hook에서 읽고, 선택한 수량과 결과는 화면 상태에 저장한다.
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

  // 현재 로그인 상태에서 수정 요청을 보내고, 저장된 항목을 판매 상세에 반영한다.
  async function handleSaveListing(changes) {
    if (!isCurrentSession()) {
      return { error: { message: '로그인 정보를 확인한 뒤 다시 시도해 주세요.' } }
    }

    await update.mutateAsync({ changes, isCurrentSession })
  }

  // 현재 로그인에서 판매 취소를 요청하고, 성공 응답을 상세에 반영한다.
  async function handleTakeDownListing() {
    if (!isCurrentSession()) {
      return { error: { message: '로그인 정보를 확인한 뒤 다시 시도해 주세요.' } }
    }

    await takeDown.mutateAsync({ isCurrentSession })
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

  // 구매 결과를 닫고 상세로 돌아간다.
  function closePurchaseResult() {
    setResult(null)
  }

  // 교환 결과를 닫고 보낸 교환 목록이 있는 상세로 돌아간다.
  function closeExchangeResult() {
    setExchangeResult(null)
  }

  // 상세 조회에 실패했을 때 최신 판매 정보를 다시 요청한다.
  function retryListing() {
    void listingQuery.refetch()
  }

  // 포인트 조회에 실패했을 때 현재 잔액을 다시 요청한다.
  function retryPointBalance() {
    void refetchMe()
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
          onClose={closePurchaseResult}
          onRefresh={refreshPurchaseStatus}
        />
      )}
      {exchangeResult && <ExchangeOfferResult result={exchangeResult} onClose={closeExchangeResult} />}
      <main className={styles.page} hidden={Boolean(result || exchangeResult)}>
        <ListingNavigation />
        {notFound ? (
          <ListingNotFound />
        ) : listingQuery.isPending ? (
          <p className={styles.unavailable} role="status">판매 정보를 불러오고 있어요.</p>
        ) : (
          <>
            {listingQuery.isError && (
              <div className={styles.unavailable} role="alert">
                <p>판매 정보를 불러오지 못했어요.</p>
                <button type="button" onClick={retryListing} disabled={listingQuery.isFetching}>
                  다시 불러오기
                </button>
              </div>
            )}
            {listing && (
              <>
                <ListingDetails listing={listing}>
                  {listing.isOwner ? (
                    <SellerActions listing={listing} onSave={handleSaveListing} onTakeDown={handleTakeDownListing} />
                  ) : (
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
                  )}
                </ListingDetails>
                {listing.isOwner ? (
                  <>
                    <ExchangeInfo listing={listing} />
                    <ApiReceivedOffers listing={listing} isCurrentSession={isCurrentSession} />
                  </>
                ) : (
                  <ApiSentOffers listing={listing} memberId={me?.id} isCurrentSession={isCurrentSession} onResult={setExchangeResult} />
                )}
                {refreshNotice && meError && (
                  <div className={styles.unavailable} role="alert">
                    <p>현재 잔액을 불러오지 못했어요.</p>
                    <button type="button" onClick={retryPointBalance} disabled={isMeFetching}>다시 불러오기</button>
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

// Mock 판매·교환 응답을 화면 상태에 저장하고 구매·교환 결과를 같은 주소에서 보여준다.
function MockListingDetail({ initialListing }) {
  const [purchaseApi] = useState(() => createMockPurchaseApi(initialListing))
  const [listing, setListing] = useState(initialListing)
  const [offers, setOffers] = useState(() => getMockReceivedOffers(initialListing).data.items)
  const [buyerPointBalance, setBuyerPointBalance] = useState(mockBuyerStartingBalance)
  const [quantity, setQuantity] = useState(1)
  const [isPurchasing, setIsPurchasing] = useState(false)
  const [result, setResult] = useState(null)
  const [exchangeResult, setExchangeResult] = useState(null)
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

  // 현재 판매 정보를 반영하고 품절됐으면 대기 중인 제안을 종료한다.
  function applyMockPurchaseListing(latestListing) {
    setListing(latestListing)
    if (latestListing.status === 'ACTIVE') return

    setOffers((current) => closeMockPendingOffers(current, latestListing))
  }

  // 응답이 끊긴 뒤 다시 조회한 잔액·보유 수량·재고를 구매 결과에 표시한다.
  async function refreshMockPurchaseStatus() {
    setResult((current) => ({ ...current, recovery: null }))

    try {
      const [member, latestListing, inventory] = await Promise.all([
        purchaseApi.getMe(),
        purchaseApi.getListing(),
        purchaseApi.getInventory(),
      ])
      const item = inventory.data.items.find((entry) => entry.card.id === card.id)

      setBuyerPointBalance(member.data.pointBalance)
      applyMockPurchaseListing(latestListing.data)
      setRefreshNotice('다시 구매하기 전에 방금 확인한 잔액과 보유 수량을 확인해 주세요.')
      setResult((current) => ({
        ...current,
        recovery: {
          pointBalance: member.data.pointBalance,
          visibleQuantity: item?.visibleQuantity ?? 0,
          remainingQuantity: latestListing.data.remainingQuantity,
        },
      }))
    } catch {
      setResult((current) => ({ ...current, recovery: { error: '현재 잔액과 수량을 불러오지 못했어요.' } }))
    }
  }

  // Mock 구매에 성공하면 수량을 1장으로 돌리고, 실패하면 고른 수량을 유지한다.
  async function handleMockPurchase(input) {
    setIsPurchasing(true)
    try {
      const { data, error } = await purchaseApi.purchase(input)
      if (error) {
        const listingChanged = listingConflictCodes.includes(error.code)
        if (listingChanged) {
          const latestListing = await purchaseApi.getListing()
          applyMockPurchaseListing(latestListing.data)
        }
        if (listingChanged || error.code === 'INSUFFICIENT_POINTS') {
          setRefreshNotice(error.message)
        }
        setResult({ card, quantity: input.quantity, error })
        return
      }

      const latestListing = await purchaseApi.getListing()
      applyMockPurchaseListing(latestListing.data)
      setBuyerPointBalance(data.buyerPointBalance)
      setQuantity(1)
      setRefreshNotice(null)
      setResult({ card, data })
    } catch {
      setResult({ card, quantity: input.quantity, outcome: 'unknown' })
      void refreshMockPurchaseStatus()
    } finally {
      setIsPurchasing(false)
    }
  }

  // 구매 결과를 닫고 판매 상세로 돌아간다.
  function closePurchaseResult() {
    setResult(null)
  }

  // 교환 결과를 닫고 보낸 제안을 확인할 수 있는 상세로 돌아간다.
  function closeExchangeResult() {
    setExchangeResult(null)
  }

  return (
    <>
      {result && (
        <PurchaseResult
          card={result.card}
          result={result}
          onClose={closePurchaseResult}
          onRefresh={refreshMockPurchaseStatus}
        />
      )}
      {exchangeResult && <ExchangeOfferResult result={exchangeResult} onClose={closeExchangeResult} />}
      <main className={styles.page} hidden={Boolean(result || exchangeResult)}>
        <ListingNavigation />
        <ListingDetails listing={listing}>
          {listing.isOwner ? (
            <>
              <SellerExchangeInfo listing={listing} />
              <SellerActions listing={listing} onSave={handleSaveListing} onTakeDown={handleTakeDownListing} canEditQuantity />
            </>
          ) : (
            <ListingAction
              listing={listing}
              quantity={quantity}
              setQuantity={setQuantity}
              buyerPointBalance={buyerPointBalance}
              refreshNotice={refreshNotice}
              onPurchase={handleMockPurchase}
              isPending={isPurchasing}
            />
          )}
        </ListingDetails>
        {listing.isOwner ? (
          <ReceivedOffers offers={offers} onResolve={handleResolveOffer} />
        ) : (
          <SentOffers
            listing={listing}
            offers={offers}
            inventoryItems={getMockOfferInventory(listing, offers).data.items}
            onPropose={handleProposeOffer}
            onCancel={handleCancelSentOffer}
            onResult={setExchangeResult}
          />
        )}
      </main>
    </>
  )
}

// 개발 서버에서만 시연용 ID를 사용하고, 그 외에는 실제 상세 API로 조회한다.
export default function ListingPurchaseDetail({ listingId }) {
  if (process.env.NODE_ENV !== 'development') return <ApiListingDetail listingId={listingId} />

  const scenario = getMockListingDetail(listingId)
  if (!scenario) return <ApiListingDetail listingId={listingId} />

  if (scenario.error) {
    return (
      <main className={styles.page}>
        <ListingNavigation />
        <ListingNotFound />
      </main>
    )
  }

  return <MockListingDetail initialListing={scenario.data} />
}
