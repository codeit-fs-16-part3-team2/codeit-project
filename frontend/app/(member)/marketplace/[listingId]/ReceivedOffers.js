import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { isMutationOutcomeUnknown } from '@/shared/api/client'
import CardTags from './CardTags'
import detailStyles from './page.module.scss'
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
function ReceivedOfferCard({ offer, onChoose, canResolve, hasLoadError }) {
  const { offeredCard, proposerNickname, status } = offer
  const [failedImage, setFailedImage] = useState(null)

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
        {failedImage === offeredCard.imageUrl ? (
          <span className={detailStyles.imageFallback}>사진을 불러오지 못했어요.</span>
        ) : (
          <Image
            src={offeredCard.imageUrl}
            alt={offeredCard.name}
            fill
            sizes="(min-width: 1024px) 360px, 50vw"
            unoptimized
            onError={() => setFailedImage(offeredCard.imageUrl)}
          />
        )}
      </div>
      <h3>{offeredCard.name}</h3>
      <div className={styles.metadata}>
        <CardTags grade={offeredCard.grade} genre={offeredCard.genre} />
        <span className={styles.proposer}>{proposerNickname}</span>
      </div>
      {offeredCard.description && <p className={styles.description}>{offeredCard.description}</p>}
      {status === 'PENDING' && !hasLoadError ? (
        <div className={styles.actions}>
          <button type="button" aria-haspopup="dialog" onClick={chooseReject} disabled={!canResolve}>거절하기</button>
          <button type="button" className={styles.approve} aria-haspopup="dialog" onClick={chooseApprove} disabled={!canResolve}>
            승인하기
          </button>
        </div>
      ) : (
        <p className={styles.status}>{status === 'PENDING' ? '현재 상태 확인 필요' : statusLabels[status]}</p>
      )}
    </li>
  )
}

// 받은 제안 목록을 보여주고, 선택한 제안의 확인창과 처리 결과를 관리한다.
export default function ReceivedOffers({ offers, onResolve, isLoading, hasLoadError, onRetry, canResolve = true }) {
  const dialogRef = useRef(null)
  const submittingRef = useRef(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selection, setSelection] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const isApproval = selection?.action === 'approve'
  const actionLabel = isApproval ? '승인' : '거절'
  const selectedOffer = offers.find((offer) => offer.id === selection?.offer.id)
  const canConfirm = canResolve && selectedOffer?.status === 'PENDING'

  // 확인할 제안의 이름과 문구가 화면에 준비된 뒤 모달을 연다.
  useEffect(() => {
    const dialog = dialogRef.current
    if (selection && dialog && !dialog.open) dialog.showModal()
  }, [selection])

  // 선택한 제안과 승인·거절 중 어떤 동작인지 확인창에 전달한다.
  function chooseOffer(offer, action) {
    setError(null)
    setNotice(null)
    setSelection({ offer, action })
  }

  // 확인창만 닫고 제안의 상태는 그대로 둔다.
  function closeConfirmation() {
    if (submittingRef.current) return

    dialogRef.current?.close()
  }

  // 닫기 버튼과 Esc 모두 다음 확인창을 열 수 있게 선택 정보를 비운다.
  function clearSelection() {
    setSelection(null)
  }

  // 요청 중에는 Esc로 확인창을 닫을 수 없게 한다.
  function handleCancel(event) {
    if (submittingRef.current) event.preventDefault()
  }

  // 같은 제안에 요청을 한 번만 보내고, 실패하면 확인창에 이유를 표시한다.
  async function confirmOffer() {
    if (!selection || !canConfirm || submittingRef.current || !dialogRef.current?.open) return

    submittingRef.current = true
    setIsSubmitting(true)
    setError(null)

    try {
      const response = await onResolve(selection.offer.id, selection.action)
      if (!response) return
      if (response.error) {
        setError(response.error.message)
        return
      }
    } catch (requestError) {
      if (requestError.code === 'AUTH_REQUIRED') return

      setError(isMutationOutcomeUnknown(requestError)
        ? '처리 결과를 확인하지 못했어요. 받은 교환 목록을 확인해 주세요.'
        : requestError.message)
      return
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }

    setNotice(`${selection.offer.offeredCard.name} 교환 제안을 ${actionLabel}했어요.`)
    closeConfirmation()
  }

  return (
    <section className={`${styles.section} ${styles.received}`} aria-labelledby="received-offers-title">
      <h2 id="received-offers-title">교환 제시 목록</h2>
      {notice && <p className={styles.notice} role="status">{notice}</p>}
      {isLoading && <p className={styles.notice} role="status">받은 교환 제안을 불러오고 있어요.</p>}
      {hasLoadError && (
        <div role="alert">
          <p className={styles.error}>받은 교환 제안을 불러오지 못했어요.</p>
          <button type="button" onClick={onRetry}>다시 불러오기</button>
        </div>
      )}
      {!isLoading && !hasLoadError && offers.length === 0 && (
        <p className={styles.notice}>받은 교환 제안이 없어요.</p>
      )}
      {offers.length > 0 && (
        <ul className={styles.grid}>
          {offers.map((offer) => (
            <ReceivedOfferCard
              key={offer.id}
              offer={offer}
              onChoose={chooseOffer}
              canResolve={canResolve}
              hasLoadError={hasLoadError}
            />
          ))}
        </ul>
      )}
      <dialog
        ref={dialogRef}
        className={`${confirmationStyles.dialog} ${confirmationStyles.sellerDialog}`}
        aria-labelledby="resolve-offer-title"
        aria-describedby="resolve-offer-description"
        onClose={clearSelection}
        onCancel={handleCancel}
      >
        {selection && (
          <div className={confirmationStyles.panel}>
            <button className={confirmationStyles.close} type="button" aria-label="교환 제안 확인 닫기" onClick={closeConfirmation} disabled={isSubmitting}>
              <picture>
                <source media="(min-width: 1024px)" srcSet="/marketplace/purchase-close-large.svg" />
                <img src="/marketplace/purchase-close.svg" alt="" />
              </picture>
            </button>
            <h2 id="resolve-offer-title">교환 제시 {actionLabel}</h2>
            <p className={confirmationStyles.description} id="resolve-offer-description">
              <span>[{selection.offer.offeredCard.grade} | {selection.offer.offeredCard.name}]</span>{' '}
              <span>교환 제안을 {actionLabel}하시겠어요?</span>
            </p>
            {error && <p className={styles.error} role="alert">{error}</p>}
            {!isSubmitting && !error && selectedOffer?.status !== 'PENDING' && (
              <p role="status">이미 처리됐거나 종료된 교환 제안이에요.</p>
            )}
            <button className={confirmationStyles.confirm} type="button" onClick={confirmOffer} disabled={isSubmitting || !canConfirm}>
              {isSubmitting ? `${actionLabel} 처리 중…` : `${actionLabel}하기`}
            </button>
          </div>
        )}
      </dialog>
    </section>
  )
}
