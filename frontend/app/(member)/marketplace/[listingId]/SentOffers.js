import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import GalleryCard from '@/features/gallery/components/GalleryCard'
import SearchBar from '@/shared/components/SearchBar'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import pickerStyles from '@/features/marketplace/components/SellCardPicker.module.scss'
import CardTags from './CardTags'
import confirmationStyles from './PurchaseConfirmation.module.scss'
import detailStyles from './page.module.scss'
import cardStyles from './ReceivedOffers.module.scss'
import styles from './SentOffers.module.scss'

const statusLabels = {
  PENDING: '대기 중',
  APPROVED: '승인됨',
  REJECTED: '거절됨',
  CANCELED_BY_PROPOSER: '취소함',
  CLOSED_LISTING_CANCELED: '판매 취소로 종료됨',
  CLOSED_SOLD_OUT: '품절로 종료됨',
}

const emptyFilters = { query: '', grade: '', genre: '' }

// 카드 이름 검색과 등급·장르 필터로 지금 제안할 수 있는 카드를 보여준다.
function OfferCardPicker({ candidates, onPick, sellerNickname }) {
  const [filters, setFilters] = useState(emptyFilters)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const query = filters.query.trim().toLocaleLowerCase()
  const grades = [...new Set(candidates.map(({ card }) => card.grade))]
  const genres = [...new Set(candidates.map(({ card }) => card.genre))]
  const matching = candidates.filter(({ card }) => (
    card.name.toLocaleLowerCase().includes(query) &&
    (!filters.grade || card.grade === filters.grade) &&
    (!filters.genre || card.genre === filters.genre)
  ))

  // 검색어, 등급, 장르 중 바뀐 항목 하나를 갱신한다.
  function changeFilter(event) {
    const { name, value } = event.currentTarget
    setFilters((current) => ({ ...current, [name]: value }))
  }

  return (
    <>
      <div className={`${pickerStyles.toolbar} ${styles.pickerToolbar}`} role="group" aria-label="교환할 카드 검색 및 필터">
        <button
          type="button"
          className={pickerStyles.filterToggle}
          aria-label={filters.grade || filters.genre ? '교환 카드 필터, 적용 중' : '교환 카드 필터'}
          aria-expanded={filtersOpen}
          aria-controls="offer-card-filters"
          data-active={Boolean(filters.grade || filters.genre)}
          onClick={() => setFiltersOpen((isOpen) => !isOpen)}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M3 6h5m4 0h9M3 12h12m4 0h2M3 18h5m4 0h9M8 3v6m7 0v6M8 15v6" />
          </svg>
        </button>
        <SearchBar
          name="query"
          label="보유 카드 검색"
          className={pickerStyles.search}
          value={filters.query}
          onChange={changeFilter}
          onFocus={() => setFiltersOpen(false)}
        />
        <div id="offer-card-filters" className={pickerStyles.filters} data-open={filtersOpen}>
          {[
            { name: 'grade', label: '등급', options: grades },
            { name: 'genre', label: '장르', options: genres },
          ].map(({ name, label, options }) => (
            <label key={name} className={pickerStyles.filter}>
              <select name={name} aria-label={label} value={filters[name]} onChange={changeFilter}>
                <option value="">{label}</option>
                {options.map((value) => <option key={value}>{value}</option>)}
              </select>
              <span className={pickerStyles.chevron} aria-hidden="true" />
            </label>
          ))}
        </div>
      </div>
      {matching.length === 0 ? <p>선택할 수 있는 포토카드가 없어요.</p> : (
        <ul className={`${pickerStyles.options} ${styles.pickerGrid}`}>
          {matching.map((item) => (
            <OfferCardChoice key={item.inventoryId} item={item} onPick={onPick} sellerNickname={sellerNickname} />
          ))}
        </ul>
      )}
    </>
  )
}

// 보유 카드 한 장을 다음 확인 단계에서 볼 수 있도록 선택한다.
function OfferCardChoice({ item, onPick, sellerNickname }) {
  // 누른 보유 카드를 선택한 카드로 전달한다.
  function chooseCard() {
    onPick(item)
  }

  return (
    <li className={pickerStyles.option}>
      <GalleryCard item={item} variant="salePicker" showAvailableQuantity sellerNickname={sellerNickname} />
      <button type="button" aria-label={`${item.card.name}, 교환 가능 ${item.availableQuantity}장`} onClick={chooseCard} />
    </li>
  )
}

// 보낸 제안을 사진 카드로 표시하고 대기 중이면 취소 확인을 열 수 있게 한다.
function SentOfferCard({ offer, onChooseCancel, cancelDisabled, hasLoadError }) {
  const { offeredCard: card, proposerNickname } = offer
  const [failedImage, setFailedImage] = useState(null)
  const statusLabel = offer.status === 'PENDING' && hasLoadError
    ? '현재 상태 확인 필요'
    : statusLabels[offer.status]
  // 이 제안을 취소할지 먼저 확인한다.
  function openCancel() {
    onChooseCancel(offer)
  }

  return (
    <li className={`${cardStyles.card} ${styles.sentCard}`}>
      <div className={cardStyles.photo}>
        {failedImage === card.imageUrl ? (
          <span className={detailStyles.imageFallback}>사진을 불러오지 못했어요.</span>
        ) : (
          <Image src={card.imageUrl} alt="" fill sizes="(min-width: 1024px) 360px, 50vw" unoptimized onError={() => setFailedImage(card.imageUrl)} />
        )}
      </div>
      <h3>{card.name}</h3>
      <div className={cardStyles.metadata}>
        <CardTags grade={card.grade} genre={card.genre} />
        {proposerNickname && <span className={cardStyles.proposer}>{proposerNickname}</span>}
      </div>
      <p className={styles.cardCount}>{statusLabel}</p>
      {offer.status === 'PENDING' && (
        <button type="button" className={styles.secondary} onClick={openCancel} disabled={cancelDisabled}>취소하기</button>
      )}
    </li>
  )
}

// 교환 희망 정보, 카드 선택과 최종 확인, 내가 제안한 카드 목록을 같은 상세에서 보여준다.
export default function SentOffers({
  listing,
  memberNickname,
  offers,
  offersLoading,
  offersFetching,
  offersError,
  onRetryOffers,
  inventoryItems,
  inventoryLoading,
  inventoryError,
  onRetryInventory,
  onPickerOpenChange,
  onPropose,
  onCancel,
  onResult,
}) {
  const pickerRef = useRef(null)
  const cancelRef = useRef(null)
  const pickerTitleRef = useRef(null)
  const pickerBodyRef = useRef(null)
  const submittingRef = useRef(false)
  const canceledOfferIdsRef = useRef(new Set())
  const [pickerOpen, setPickerOpen] = useState(false)
  const [selectedCard, setSelectedCard] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [notice, setNotice] = useState(null)
  const [cancelError, setCancelError] = useState(null)
  const [proposalError, setProposalError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [canceledOfferIds, setCanceledOfferIds] = useState(() => new Set())
  const canPropose = listing.status === 'ACTIVE' && listing.remainingQuantity > 0
  const { wantedGrade, wantedGenre, wantedDescription } = listing
  const hasWishes = Boolean(wantedGrade || wantedGenre || wantedDescription)
  // 목록을 다시 읽는 동안 이전에 표시한 대기 상태로 취소하지 않도록 막는다.
  const isCancelBlocked = isSubmitting || offersFetching || offersError
  // 취소 성공이 확인된 제안은 목록 응답이 오기 전에도 취소 상태로 표시한다.
  const visibleOffers = offers.map((offer) => {
    if (offer.status !== 'PENDING' || !canceledOfferIds.has(offer.id)) return offer

    return { ...offer, status: 'CANCELED_BY_PROPOSER' }
  })
  const isCancelTargetPending = visibleOffers.some((offer) => offer.id === cancelTarget?.id && offer.status === 'PENDING')
  const candidates = inventoryItems.filter((item) => (
    item.card.id !== listing.card.id && item.availableQuantity > 0
  ))

  // 선택 단계가 바뀌면 제목으로 초점을 옮겨 현재 화면을 바로 읽을 수 있게 한다.
  useEffect(() => {
    if (!pickerOpen) return

    pickerTitleRef.current?.focus({ preventScroll: true })
    if (selectedCard && pickerBodyRef.current) pickerBodyRef.current.scrollTop = 0
  }, [pickerOpen, selectedCard])

  // 제안에 쓸 보유 카드를 고르는 화면을 연다.
  function openPicker() {
    const dialog = pickerRef.current
    if (!canPropose || !dialog || dialog.open) return

    setSelectedCard(null)
    setPickerOpen(true)
    onPickerOpenChange?.(true)
    dialog.showModal()
  }

  // 카드 선택이나 제안 확인을 종료하고 상세로 돌아간다.
  function closePicker() {
    if (submittingRef.current) return

    pickerRef.current?.close()
  }

  // 닫힌 선택 화면의 검색·선택 상태가 다음번에 남지 않도록 초기화한다.
  function resetPicker() {
    setSelectedCard(null)
    setPickerOpen(false)
    setProposalError(null)
    onPickerOpenChange?.(false)
  }

  // 고른 카드를 확인 화면에 표시한다.
  function pickCard(item) {
    setProposalError(null)
    setSelectedCard(item)
  }

  // 카드 선택 화면으로 돌아가 다른 카드를 고를 수 있게 한다.
  function returnToPicker() {
    setProposalError(null)
    setSelectedCard(null)
  }

  // 확인 화면에서 제안을 한 번만 보내고 같은 주소에 결과를 보여준다.
  async function confirmProposal() {
    if (submittingRef.current || !canPropose || !selectedCard || !pickerRef.current?.open) return

    submittingRef.current = true
    setIsSubmitting(true)
    setProposalError(null)
    let response
    try {
      response = await onPropose({ offeredInventoryId: selectedCard.inventoryId })
    } catch (error) {
      if (error.code === 'AUTH_REQUIRED') return

      if (!isMutationOutcomeUnknown(error)) {
        response = { error }
      } else {
        response = {
          outcome: 'unknown',
          error: { message: '보낸 교환 목록에서 결과를 확인해 주세요. 결과 확인 전에는 같은 카드로 다시 제안할 수 없어요.' },
        }
      }
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }

    if (!response) return
    if (response.precheckError) {
      setProposalError(response.precheckError)
      return
    }

    closePicker()
    onResult(response)
  }

  // 취소할 제안을 확인창에 전달한다.
  function openCancel(offer) {
    const dialog = cancelRef.current
    if (submittingRef.current || isCancelBlocked || !dialog || dialog.open) return
    if (canceledOfferIdsRef.current.has(offer.id)) return

    setCancelError(null)
    setCancelTarget(offer)
    dialog.showModal()
  }

  // 확인창을 닫고 보낸 제안 상태를 그대로 둔다.
  function closeCancel() {
    if (submittingRef.current) return

    cancelRef.current?.close()
  }

  // 취소 확인창이 닫히면 선택했던 제안을 비운다.
  function resetCancel() {
    setCancelTarget(null)
  }

  // 대기 제안을 취소하고, 실패하면 확인창에서 상태를 안내한다.
  async function confirmCancel() {
    if (submittingRef.current || isCancelBlocked || !isCancelTargetPending || !cancelRef.current?.open) return
    if (canceledOfferIdsRef.current.has(cancelTarget.id)) return

    submittingRef.current = true
    setIsSubmitting(true)
    setCancelError(null)
    try {
      const response = await onCancel(cancelTarget.id)
      if (!response) return
      if (response.error) {
        setCancelError(response.error.message)
        return
      }

      // 화면이 다시 그려지기 전의 클릭도 막도록 성공한 제안 ID를 바로 기록한다.
      canceledOfferIdsRef.current.add(cancelTarget.id)
      setCanceledOfferIds(new Set(canceledOfferIdsRef.current))
    } catch (error) {
      if (error.code === 'AUTH_REQUIRED') return

      setCancelError(isMutationOutcomeUnknown(error)
        ? '취소 결과를 확인하지 못했어요. 보낸 교환 목록을 확인해 주세요.'
        : error.message)
      return
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }

    setNotice('교환 제안을 취소했어요.')
    closeCancel()
  }

  // 요청이 끝날 때까지 Esc로 확인창을 닫을 수 없게 한다.
  function handleDialogCancel(event) {
    if (submittingRef.current) event.preventDefault()
  }

  return (
    <>
      {(hasWishes || canPropose) && (
        <section className={detailStyles.exchange} aria-labelledby="exchange-title">
          <h2 id="exchange-title">교환 희망 정보</h2>
          <div className={detailStyles.exchangeDetails}>
            {wantedDescription && <p>{wantedDescription}</p>}
            {(wantedGrade || wantedGenre) && <CardTags grade={wantedGrade} genre={wantedGenre} />}
            {!hasWishes && <p>등록된 교환 희망 조건이 없어요.</p>}
          </div>
          {canPropose && (
            <button type="button" className={styles.propose} aria-haspopup="dialog" onClick={openPicker}>
              포토카드 교환하기
            </button>
          )}
        </section>
      )}

      <section className={`${cardStyles.section} ${styles.sentSection}`} aria-labelledby="sent-offers-title">
        <h2 id="sent-offers-title">내가 제시한 교환 목록</h2>
        {notice && <p role="status">{notice}</p>}
        {offersLoading && <p role="status">보낸 교환 제안을 불러오고 있어요.</p>}
        {offersError && (
          <div role="alert">
            <p>보낸 교환 제안을 불러오지 못했어요.</p>
            <button type="button" className={styles.secondary} onClick={onRetryOffers} disabled={offersFetching}>다시 불러오기</button>
          </div>
        )}
        {!offersLoading && !offersError && offers.length === 0 && <p>보낸 교환 제안이 없어요.</p>}
        {offers.length > 0 && (
          <ul className={`${cardStyles.grid} ${styles.sentGrid}`}>
            {visibleOffers.map((offer) => (
              <SentOfferCard
                key={offer.id}
                offer={offer}
                onChooseCancel={openCancel}
                cancelDisabled={isCancelBlocked}
                hasLoadError={offersError}
              />
            ))}
          </ul>
        )}
      </section>

      {canPropose && (
        <dialog ref={pickerRef} className={`${pickerStyles.dialog} ${styles.picker} ${selectedCard ? styles.reviewDialog : ''}`} aria-labelledby="offer-picker-title" onClose={resetPicker} onCancel={handleDialogCancel}>
          {selectedCard && (
            <div className={styles.reviewNavigation}>
              <button type="button" aria-label="교환 카드 선택으로 돌아가기" onClick={returnToPicker} disabled={isSubmitting}>
                <img src="/marketplace/detail-back.svg" width="24" height="24" alt="" />
              </button>
              <span>포토카드 교환하기</span>
            </div>
          )}
          <header className={`${pickerStyles.dialogHeader} ${styles.pickerHeader}`}>
            <button
              className={`${pickerStyles.closeButton} ${styles.pickerClose}`}
              type="button"
              aria-label="교환 카드 선택 닫기"
              disabled={isSubmitting}
              onClick={closePicker}
            >
              <img src="/marketplace/purchase-close.svg" width="28" height="28" alt="" />
            </button>
            <p className={`${pickerStyles.breadcrumb} ${styles.pickerContext}`}>{selectedCard ? '포토카드 교환하기' : '마이갤러리'}</p>
            <h2 id="offer-picker-title" className={pickerStyles.title} ref={pickerTitleRef} tabIndex={-1}>{selectedCard ? selectedCard.card.name : '포토카드 교환하기'}</h2>
          </header>
          <div ref={pickerBodyRef} className={`${pickerStyles.dialogBody} ${styles.pickerBody}`}>
            {pickerOpen && (
              <div hidden={Boolean(selectedCard)}>
                {inventoryLoading && <p role="status">보유 카드를 불러오고 있어요.</p>}
                {inventoryError && (
                  <div role="alert">
                    <p>보유 카드를 불러오지 못했어요.</p>
                    <button type="button" className={styles.secondary} onClick={onRetryInventory}>다시 불러오기</button>
                  </div>
                )}
                {!inventoryLoading && !inventoryError && <OfferCardPicker candidates={candidates} onPick={pickCard} sellerNickname={memberNickname} />}
              </div>
            )}
            {selectedCard && (
              <div className={styles.review}>
                <GalleryCard item={selectedCard} variant="tradeReview" showAvailableQuantity sellerNickname={memberNickname} />
                <div className={styles.reviewSummary}>
                  <p>교환 수량 <strong>1장</strong></p>
                  {proposalError && <p role="alert">{proposalError}</p>}
                  <div className={styles.reviewActions}>
                    <button type="button" className={styles.secondary} onClick={returnToPicker} disabled={isSubmitting}>취소하기</button>
                    <button type="button" className={styles.primary} onClick={confirmProposal} disabled={isSubmitting}>{isSubmitting ? '제안 보내는 중…' : '교환하기'}</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </dialog>
      )}

      <dialog
        ref={cancelRef}
        className={`${confirmationStyles.dialog} ${confirmationStyles.buyerDialog}`}
        aria-labelledby="offer-cancel-title"
        aria-describedby="offer-cancel-description"
        onClose={resetCancel}
        onCancel={handleDialogCancel}
      >
        <div className={confirmationStyles.panel}>
          <button className={confirmationStyles.close} type="button" aria-label="교환 제시 취소 확인 닫기" onClick={closeCancel} disabled={isSubmitting}>
            <img src="/marketplace/purchase-close.svg" alt="" />
          </button>
          <h2 id="offer-cancel-title">교환 제시 취소</h2>
          <p className={confirmationStyles.description} id="offer-cancel-description">
            {cancelTarget?.offeredCard.name} 교환 제시를 취소하시겠습니까?
          </p>
          {cancelError && <p role="alert">{cancelError}</p>}
          {offersFetching && !isSubmitting && <p role="status">제안 상태를 다시 확인하고 있어요.</p>}
          {cancelTarget && !isCancelBlocked && !isCancelTargetPending && !cancelError && (
            <p role="status">이미 처리됐거나 종료된 교환 제안이에요.</p>
          )}
          <button type="button" className={confirmationStyles.confirm} onClick={confirmCancel} disabled={isCancelBlocked || !isCancelTargetPending}>{isSubmitting ? '취소하는 중…' : '취소하기'}</button>
        </div>
      </dialog>
    </>
  )
}
