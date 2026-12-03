import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { getMockOfferInventory } from '../../../../features/marketplace/mocks/sentOffers'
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

// 보유 카드나 이미 제안한 카드의 사진, 이름, 등급과 장르를 공통으로 표시한다.
function OfferCardPreview({ card }) {
  return (
    <>
      <div className={cardStyles.photo}>
        <Image src={card.imageUrl} alt="" fill sizes="(min-width: 768px) 330px, 50vw" unoptimized />
      </div>
      <strong className={styles.cardName}>{card.name}</strong>
      <CardTags grade={card.grade} genre={card.genre} />
    </>
  )
}

// 카드 이름 검색과 등급·장르 필터로 지금 제안할 수 있는 카드를 보여준다.
function OfferCardPicker({ candidates, onPick }) {
  const [filters, setFilters] = useState(emptyFilters)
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
      <div className={styles.filters}>
        <input
          type="search"
          name="query"
          aria-label="보유 카드 검색"
          placeholder="검색"
          value={filters.query}
          onChange={changeFilter}
        />
        <select name="grade" aria-label="등급" value={filters.grade} onChange={changeFilter}>
          <option value="">등급</option>
          {grades.map((grade) => <option key={grade}>{grade}</option>)}
        </select>
        <select name="genre" aria-label="장르" value={filters.genre} onChange={changeFilter}>
          <option value="">장르</option>
          {genres.map((genre) => <option key={genre}>{genre}</option>)}
        </select>
      </div>
      {matching.length === 0 ? <p>선택할 수 있는 포토카드가 없어요.</p> : (
        <ul className={styles.pickerGrid}>
          {matching.map((item) => (
            <OfferCardChoice key={item.inventoryId} item={item} onPick={onPick} />
          ))}
        </ul>
      )}
    </>
  )
}

// 보유 카드 한 장을 다음 확인 단계에서 볼 수 있도록 선택한다.
function OfferCardChoice({ item, onPick }) {
  // 누른 보유 카드를 선택한 카드로 전달한다.
  function chooseCard() {
    onPick(item)
  }

  return (
    <li>
      <button type="button" className={styles.cardChoice} onClick={chooseCard}>
        <OfferCardPreview card={item.card} />
        <span className={styles.cardCount}>교환 가능 {item.availableQuantity}장</span>
      </button>
    </li>
  )
}

// 보낸 제안을 사진 카드로 표시하고 대기 중이면 취소 확인을 열 수 있게 한다.
function SentOfferCard({ offer, onChooseCancel }) {
  // 이 제안을 취소할지 먼저 확인한다.
  function openCancel() {
    onChooseCancel(offer)
  }

  return (
    <li className={cardStyles.card}>
      <OfferCardPreview card={offer.offeredCard} />
      <p className={styles.cardCount}>{statusLabels[offer.status]}</p>
      {offer.status === 'PENDING' && (
        <button type="button" className={styles.secondary} onClick={openCancel}>취소하기</button>
      )}
    </li>
  )
}

// 교환 희망 정보, 카드 선택과 최종 확인, 내가 제안한 카드 목록을 같은 상세에서 보여준다.
export default function SentOffers({ listing, offers, onPropose, onCancel, onResult }) {
  const pickerRef = useRef(null)
  const cancelRef = useRef(null)
  const pickerTitleRef = useRef(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [selectedCard, setSelectedCard] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [notice, setNotice] = useState(null)
  const canPropose = listing.status === 'ACTIVE' && listing.remainingQuantity > 0
  const { wantedGrade, wantedGenre, wantedDescription } = listing
  const hasWishes = Boolean(wantedGrade || wantedGenre || wantedDescription)
  const { data: inventory } = getMockOfferInventory(listing, offers)
  const candidates = inventory.items.filter((item) => (
    item.card.id !== listing.card.id && item.availableQuantity > 0
  ))

  // 선택 단계가 바뀌면 제목으로 초점을 옮겨 현재 화면을 바로 읽을 수 있게 한다.
  useEffect(() => {
    if (pickerOpen) pickerTitleRef.current?.focus()
  }, [pickerOpen, selectedCard])

  // 제안에 쓸 보유 카드를 고르는 화면을 연다.
  function openPicker() {
    const dialog = pickerRef.current
    if (!canPropose || !dialog || dialog.open) return

    setSelectedCard(null)
    setPickerOpen(true)
    dialog.showModal()
  }

  // 카드 선택이나 제안 확인을 종료하고 상세로 돌아간다.
  function closePicker() {
    pickerRef.current?.close()
  }

  // 닫힌 선택 화면의 검색·선택 상태가 다음번에 남지 않도록 초기화한다.
  function resetPicker() {
    setSelectedCard(null)
    setPickerOpen(false)
  }

  // 고른 카드를 확인 화면에 표시한다.
  function pickCard(item) {
    setSelectedCard(item)
  }

  // 카드 선택 화면으로 돌아가 다른 카드를 고를 수 있게 한다.
  function returnToPicker() {
    setSelectedCard(null)
  }

  // 확인 화면에서만 카드를 제안하고, 응답을 같은 주소의 결과 화면에 전달한다.
  function confirmProposal() {
    if (!selectedCard || !pickerRef.current?.open) return

    const response = onPropose({ offeredInventoryId: selectedCard.inventoryId })
    closePicker()
    onResult(response)
  }

  // 취소할 제안을 확인창에 전달한다.
  function openCancel(offer) {
    const dialog = cancelRef.current
    if (!dialog || dialog.open) return

    setCancelTarget(offer)
    dialog.showModal()
  }

  // 확인창을 닫고 보낸 제안 상태를 그대로 둔다.
  function closeCancel() {
    cancelRef.current?.close()
  }

  // 취소 확인창이 닫히면 선택했던 제안을 비운다.
  function resetCancel() {
    setCancelTarget(null)
  }

  // 취소 확정 후 결과를 보낸 제안 목록 근처에 표시한다.
  function confirmCancel() {
    if (!cancelTarget || !cancelRef.current?.open) return

    const response = onCancel(cancelTarget.id)
    if (response.error) {
      setNotice({ message: response.error.message, isError: true })
      closeCancel()
      return
    }

    setNotice({ message: '교환 제안을 취소했어요.' })
    closeCancel()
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

      <section className={cardStyles.section} aria-labelledby="sent-offers-title">
        <h2 id="sent-offers-title">내가 제시한 교환 목록</h2>
        {notice && <p role={notice.isError ? 'alert' : 'status'}>{notice.message}</p>}
        {offers.length === 0 ? <p>보낸 교환 제안이 없어요.</p> : (
          <ul className={cardStyles.grid}>
            {offers.map((offer) => <SentOfferCard key={offer.id} offer={offer} onChooseCancel={openCancel} />)}
          </ul>
        )}
      </section>

      {canPropose && (
        <dialog ref={pickerRef} className={styles.picker} aria-labelledby="offer-picker-title" onClose={resetPicker}>
          <div className={styles.panel}>
            <button
              className={confirmationStyles.close}
              type="button"
              aria-label="교환 카드 선택 닫기"
              onClick={closePicker}
            >
              <img src="/marketplace/purchase-close.svg" alt="" />
            </button>
            <p className={styles.context}>{selectedCard ? '포토카드 교환하기' : '마이갤러리'}</p>
            <h2 id="offer-picker-title" ref={pickerTitleRef} tabIndex={-1}>{selectedCard ? selectedCard.card.name : '포토카드 교환하기'}</h2>
            {pickerOpen && (
              <div hidden={Boolean(selectedCard)}>
                <OfferCardPicker candidates={candidates} onPick={pickCard} />
              </div>
            )}
            {selectedCard && (
              <div className={styles.review}>
                <div className={cardStyles.card}>
                  <OfferCardPreview card={selectedCard.card} />
                  <span className={styles.cardCount}>교환 수량 1장</span>
                </div>
                <div className={styles.reviewActions}>
                  <button type="button" className={styles.secondary} onClick={returnToPicker}>취소하기</button>
                  <button type="button" className={styles.primary} onClick={confirmProposal}>교환하기</button>
                </div>
              </div>
            )}
          </div>
        </dialog>
      )}

      <dialog
        ref={cancelRef}
        className={confirmationStyles.dialog}
        aria-labelledby="offer-cancel-title"
        aria-describedby="offer-cancel-description"
        onClose={resetCancel}
      >
        <div className={confirmationStyles.panel}>
          <button className={confirmationStyles.close} type="button" aria-label="교환 제시 취소 확인 닫기" onClick={closeCancel}>
            <img src="/marketplace/purchase-close.svg" alt="" />
          </button>
          <h2 id="offer-cancel-title">교환 제시 취소</h2>
          <p className={confirmationStyles.description} id="offer-cancel-description">
            {cancelTarget?.offeredCard.name} 교환 제시를 취소하시겠습니까?
          </p>
          <button type="button" className={confirmationStyles.confirm} onClick={confirmCancel}>취소하기</button>
        </div>
      </dialog>
    </>
  )
}
