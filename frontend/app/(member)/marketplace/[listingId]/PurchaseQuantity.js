'use client'

import { useRef, useState } from 'react'
import styles from './page.module.scss'
import modalStyles from './PurchaseConfirmation.module.scss'

// 구매 수량과 총 가격을 보여주고, 확인 모달에서 구매를 요청하는 영역이다.
export default function PurchaseQuantity({
  listing,
  quantity,
  setQuantity,
  buyerPointBalance,
  refreshNotice,
  onPurchase,
  isPending,
  isBlocked,
  isRefreshing,
}) {
  const { card, unitPrice, remainingQuantity } = listing
  const dialogRef = useRef(null)
  const submittingRef = useRef(false)
  const [confirmation, setConfirmation] = useState(null)
  const totalPrice = unitPrice * quantity
  let maxQuantity = listing.status === 'ACTIVE' ? remainingQuantity : 0
  // 다시 시도할 때는 갱신된 잔액도 구매 한도에 반영한다. 0P 카드는 재고로만 제한한다.
  if (refreshNotice && unitPrice > 0) {
    maxQuantity = Math.min(maxQuantity, Math.floor(buyerPointBalance / unitPrice))
  }
  const canPurchase = !isBlocked && !isPending && quantity <= maxQuantity

  // 구매 수량을 한 장 줄이되 최소 1장은 유지한다.
  function decreaseQuantity() {
    setQuantity((current) => {
      if (current <= 1) return current
      return current - 1
    })
  }

  // 현재 구매 가능한 수량 안에서 한 장을 늘린다.
  function increaseQuantity() {
    setQuantity((current) => {
      if (current >= maxQuantity) return current
      return current + 1
    })
  }

  // 구매할 수 있는 상태에서 수량과 장당 가격을 저장하고 확인 창을 연다.
  function openConfirmation() {
    const dialog = dialogRef.current
    if (!canPurchase || !dialog || dialog.open) return

    setConfirmation({ quantity, expectedUnitPrice: unitPrice })
    dialog.showModal()
  }

  // 확인 모달을 닫는다. 구매 요청이 진행 중일 때만 닫기 동작을 막는다.
  function closeConfirmation() {
    if (submittingRef.current) return

    dialogRef.current?.close()
  }

  // 모달 바깥 배경을 직접 클릭했을 때만 확인 모달을 닫는다.
  function handleBackdropClick(event) {
    if (event.target !== event.currentTarget) return

    closeConfirmation()
  }

  // 구매 요청 중에는 Esc를 눌러도 확인 모달이 닫히지 않게 한다.
  function handleCancel(event) {
    if (submittingRef.current) event.preventDefault()
  }

  // 확인 창에 표시한 수량과 장당 가격으로 구매를 한 번만 요청한다.
  async function handlePurchase() {
    if (isBlocked || isPending || submittingRef.current || !confirmation || !dialogRef.current?.open) return

    submittingRef.current = true
    try {
      await onPurchase(confirmation)
    } finally {
      submittingRef.current = false
      closeConfirmation()
    }
  }

  return (
    <div className={styles.purchase}>
      {refreshNotice && (
        <p className={styles.purchaseNotice} role="status">
          {refreshNotice}{' '}
          {isRefreshing ? '현재 가격과 수량을 다시 확인하고 있어요.' : !isBlocked && (
            maxQuantity > 0
              ? `현재 최대 ${maxQuantity}장까지 구매할 수 있어요.`
              : '현재 구매할 수 있는 수량이 없어요.'
          )}
        </p>
      )}
      <div className={styles.purchaseRow}>
        <span id="purchase-quantity-label">구매수량</span>
        <div className={styles.quantityControls} role="group" aria-labelledby="purchase-quantity-label">
          <button
            type="button"
            aria-label="구매 수량 줄이기"
            disabled={quantity <= 1 || maxQuantity === 0}
            onClick={decreaseQuantity}
          >
            <img src="/marketplace/purchase-minus.svg" alt="" />
          </button>
          <span>{quantity}</span>
          <button
            type="button"
            aria-label="구매 수량 늘리기"
            disabled={quantity >= maxQuantity}
            onClick={increaseQuantity}
          >
            <img src="/marketplace/purchase-plus.svg" alt="" />
          </button>
        </div>
      </div>
      <div className={styles.purchaseRow}>
        <span id="purchase-total-label">총 가격</span>
        <output className={styles.purchaseTotal} aria-labelledby="purchase-total-label">
          <strong>{totalPrice.toLocaleString('ko-KR')} P</strong>
          <span>({quantity}장)</span>
        </output>
      </div>
      <button
        className={styles.purchaseButton}
        type="button"
        aria-haspopup="dialog"
        disabled={!canPurchase}
        onClick={openConfirmation}
      >
        포토카드 구매하기
      </button>
      <dialog
        className={`${modalStyles.dialog} ${modalStyles.buyerDialog}`}
        ref={dialogRef}
        aria-labelledby="purchase-confirmation-title"
        aria-describedby="purchase-confirmation-description"
        onClick={handleBackdropClick}
        onCancel={handleCancel}
      >
        <div className={modalStyles.panel}>
          <button className={modalStyles.close} type="button" aria-label="구매 확인 닫기" disabled={isPending} onClick={closeConfirmation}>
            <picture>
              <source media="(min-width: 1024px)" srcSet="/marketplace/purchase-close-large.svg" />
              <img src="/marketplace/purchase-close.svg" alt="" />
            </picture>
          </button>
          <h2 id="purchase-confirmation-title">포토카드 구매</h2>
          <p className={modalStyles.description} id="purchase-confirmation-description">
            <span>[{card.grade} | {card.name}]</span>{' '}
            {confirmation && (
              <span>
                {confirmation.quantity}장을 {(confirmation.quantity * confirmation.expectedUnitPrice).toLocaleString('ko-KR')} P에 구매하시겠습니까?
              </span>
            )}
          </p>
          <button className={modalStyles.confirm} type="button" disabled={isBlocked || isPending} onClick={handlePurchase}>
            {isPending ? '구매 처리 중…' : '구매하기'}
          </button>
        </div>
      </dialog>
    </div>
  )
}
