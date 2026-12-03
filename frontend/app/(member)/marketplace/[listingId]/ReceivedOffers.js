import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import CardTags from './CardTags'
import confirmationStyles from './PurchaseConfirmation.module.scss'
import styles from './ReceivedOffers.module.scss'

const statusLabels = {
  APPROVED: '승인됨',
  REJECTED: '거절됨',
  CANCELED_BY_PROPOSER: '제안자가 취소함',
  CLOSED_LISTING_CANCELED: '판매 취소로 종료됨',
  CLOSED_SOLD_OUT: '품절로 종료됨',
}

// 제안 카드와 제안자를 표시하고, 대기 중인 카드에만 거절·승인 버튼을 둔다.
function ReceivedOfferCard({ offer, onChoose }) {
  const { offeredCard, proposerNickname, status } = offer

  // 이 카드의 거절 확인창을 연다.
  function chooseReject() {
    onChoose(offer, 'reject')
  }

  // 이 카드의 승인 확인창을 연다.
  function chooseApprove() {
    onChoose(offer, 'approve')
  }

  return (
    <li className={styles.card}>
      <div className={styles.photo}>
        <Image
          src={offeredCard.imageUrl}
          alt={offeredCard.name}
          fill
          sizes="(min-width: 768px) 330px, 50vw"
          unoptimized
        />
      </div>
      <h3>{offeredCard.name}</h3>
      <div className={styles.metadata}>
        <CardTags grade={offeredCard.grade} genre={offeredCard.genre} />
        <span className={styles.proposer}>{proposerNickname}</span>
      </div>
      <p className={styles.description}>{offeredCard.description}</p>
      {status === 'PENDING' ? (
        <div className={styles.actions}>
          <button type="button" aria-haspopup="dialog" onClick={chooseReject}>거절하기</button>
          <button type="button" className={styles.approve} aria-haspopup="dialog" onClick={chooseApprove}>
            승인하기
          </button>
        </div>
      ) : (
        <p className={styles.status}>{statusLabels[status]}</p>
      )}
    </li>
  )
}

// 받은 제안 목록을 보여주고, 선택한 제안의 확인창과 처리 결과를 관리한다.
export default function ReceivedOffers({ offers, onResolve }) {
  const dialogRef = useRef(null)
  const [selection, setSelection] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const isApproval = selection?.action === 'approve'
  const actionLabel = isApproval ? '승인' : '거절'

  // 확인할 제안의 이름과 문구가 화면에 준비된 뒤 모달을 연다.
  useEffect(() => {
    const dialog = dialogRef.current
    if (selection && dialog && !dialog.open) dialog.showModal()
  }, [selection])

  // 선택한 제안과 승인·거절 중 어떤 동작인지 확인창에 전달한다.
  function chooseOffer(offer, action) {
    setError(null)
    setSelection({ offer, action })
  }

  // 확인창만 닫고 제안의 상태는 그대로 둔다.
  function closeConfirmation() {
    dialogRef.current?.close()
  }

  // 닫기 버튼과 Esc 모두 다음 확인창을 열 수 있게 선택 정보를 비운다.
  function clearSelection() {
    setSelection(null)
  }

  // 확인 버튼을 누르면 제안을 처리하고, 실패하면 확인창에 이유를 표시한다.
  function confirmOffer() {
    if (!selection || !dialogRef.current?.open) return

    const response = onResolve(selection.offer.id, selection.action)
    if (response.error) {
      setError(response.error.message)
      return
    }

    setNotice(`${selection.offer.offeredCard.name} 교환 제안을 ${actionLabel}했어요.`)
    closeConfirmation()
  }

  return (
    <section className={styles.section} aria-labelledby="received-offers-title">
      <h2 id="received-offers-title">교환 제시 목록</h2>
      {notice && <p className={styles.notice} role="status">{notice}</p>}
      {offers.length === 0 ? <p className={styles.notice}>받은 교환 제안이 없어요.</p> : (
        <ul className={styles.grid}>
          {offers.map((offer) => <ReceivedOfferCard key={offer.id} offer={offer} onChoose={chooseOffer} />)}
        </ul>
      )}
      <dialog
        ref={dialogRef}
        className={confirmationStyles.dialog}
        aria-labelledby="resolve-offer-title"
        aria-describedby="resolve-offer-description"
        onClose={clearSelection}
      >
        {selection && (
          <div className={confirmationStyles.panel}>
            <button className={confirmationStyles.close} type="button" aria-label="교환 제안 확인 닫기" onClick={closeConfirmation}>
              <picture>
                <source media="(min-width: 1024px)" srcSet="/marketplace/purchase-close-large.svg" />
                <img src="/marketplace/purchase-close.svg" alt="" />
              </picture>
            </button>
            <h2 id="resolve-offer-title">교환 제시 {actionLabel}</h2>
            <p className={confirmationStyles.description} id="resolve-offer-description">
              <span>[{selection.offer.offeredCard.grade}] {selection.offer.offeredCard.name}</span>{' '}
              <span>교환 제안을 {actionLabel}하시겠어요?</span>
            </p>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <button className={confirmationStyles.confirm} type="button" onClick={confirmOffer}>{actionLabel}하기</button>
          </div>
        )}
      </dialog>
    </section>
  )
}
