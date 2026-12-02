'use client'

import { useRef, useState } from 'react'
import styles from './page.module.scss'
import modalStyles from './PurchaseConfirmation.module.scss'

export default function PurchaseQuantity({ listing, buyerPointBalance, refreshNotice, onPurchase, onPurchaseResult }) {
  const { card, unitPrice, remainingQuantity } = listing
  const dialogRef = useRef(null)
  const submittingRef = useRef(false)
  const [quantity, setQuantity] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const totalPrice = unitPrice * quantity
  let maxQuantity = listing.status === 'ACTIVE' ? remainingQuantity : 0
  if (refreshNotice && unitPrice > 0) {
    maxQuantity = Math.min(maxQuantity, Math.floor(buyerPointBalance / unitPrice))
  }
  const canPurchase = quantity <= maxQuantity

  function decreaseQuantity() {
    setQuantity((current) => {
      if (current <= 1) return current
      return current - 1
    })
  }

  function increaseQuantity() {
    setQuantity((current) => {
      if (current >= maxQuantity) return current
      return current + 1
    })
  }

  function openConfirmation() {
    const dialog = dialogRef.current
    if (!canPurchase || !dialog || dialog.open) return

    dialog.showModal()
  }

  function closeConfirmation() {
    if (submittingRef.current) return

    dialogRef.current?.close()
  }

  function handleBackdropClick(event) {
    if (event.target !== event.currentTarget) return

    closeConfirmation()
  }

  function handleCancel(event) {
    if (submittingRef.current) event.preventDefault()
  }

  async function handlePurchase() {
    if (!canPurchase || submittingRef.current || !dialogRef.current?.open) return

    submittingRef.current = true
    setIsSubmitting(true)
    let response

    try {
      response = await onPurchase({ quantity, expectedUnitPrice: unitPrice })
    } catch {
      response = { error: { code: 'INTERNAL_ERROR', message: '구매를 처리하는 중 오류가 발생했어요.' } }
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }

    closeConfirmation()
    onPurchaseResult({ ...response, quantity })
  }

  return (
    <div className={styles.purchase}>
      {refreshNotice && (
        <p className={styles.purchaseNotice} role="status">
          {refreshNotice} {maxQuantity > 0
            ? `현재 최대 ${maxQuantity}장까지 구매할 수 있어요.`
            : '현재 구매할 수 있는 수량이 없어요.'}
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
        className={modalStyles.dialog}
        ref={dialogRef}
        aria-labelledby="purchase-confirmation-title"
        aria-describedby="purchase-confirmation-description"
        onClick={handleBackdropClick}
        onCancel={handleCancel}
      >
        <div className={modalStyles.panel}>
          <button className={modalStyles.close} type="button" aria-label="구매 확인 닫기" disabled={isSubmitting} onClick={closeConfirmation}>
            <picture>
              <source media="(min-width: 1024px)" srcSet="/marketplace/purchase-close-large.svg" />
              <img src="/marketplace/purchase-close.svg" alt="" />
            </picture>
          </button>
          <h2 id="purchase-confirmation-title">포토카드 구매</h2>
          <p className={modalStyles.description} id="purchase-confirmation-description">
            <span>[{card.grade} | {card.name}]</span>{' '}
            <span>{quantity}장을 구매하시겠습니까?</span>
          </p>
          <button className={modalStyles.confirm} type="button" disabled={isSubmitting} onClick={handlePurchase}>
            {isSubmitting ? '구매 처리 중…' : '구매하기'}
          </button>
        </div>
      </dialog>
    </div>
  )
}
