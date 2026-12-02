'use client'

import { useRef, useState } from 'react'
import styles from './page.module.scss'
import modalStyles from './PurchaseConfirmation.module.scss'

export default function PurchaseQuantity({ cardName, cardGrade, unitPrice, remainingQuantity }) {
  const dialogRef = useRef(null)
  const [quantity, setQuantity] = useState(1)
  const totalPrice = unitPrice * quantity

  function decreaseQuantity() {
    setQuantity((current) => {
      if (current <= 1) return current
      return current - 1
    })
  }

  function increaseQuantity() {
    setQuantity((current) => {
      if (current >= remainingQuantity) return current
      return current + 1
    })
  }

  function openConfirmation() {
    const dialog = dialogRef.current
    if (!dialog || dialog.open) return

    dialog.showModal()
  }

  function closeConfirmation() {
    dialogRef.current?.close()
  }

  function handleBackdropClick(event) {
    if (event.target !== event.currentTarget) return

    closeConfirmation()
  }

  return (
    <div className={styles.purchase}>
      <div className={styles.purchaseRow}>
        <span id="purchase-quantity-label">구매수량</span>
        <div className={styles.quantityControls} role="group" aria-labelledby="purchase-quantity-label">
          <button
            type="button"
            aria-label="구매 수량 줄이기"
            disabled={quantity <= 1}
            onClick={decreaseQuantity}
          >
            <img src="/marketplace/purchase-minus.svg" alt="" />
          </button>
          <span>{quantity}</span>
          <button
            type="button"
            aria-label="구매 수량 늘리기"
            disabled={quantity >= remainingQuantity}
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
      >
        <div className={modalStyles.panel}>
          <button className={modalStyles.close} type="button" aria-label="구매 확인 닫기" onClick={closeConfirmation}>
            <picture>
              <source media="(min-width: 1024px)" srcSet="/marketplace/purchase-close-large.svg" />
              <img src="/marketplace/purchase-close.svg" alt="" />
            </picture>
          </button>
          <h2 id="purchase-confirmation-title">포토카드 구매</h2>
          <p className={modalStyles.description} id="purchase-confirmation-description">
            <span>[{cardGrade} | {cardName}]</span>{' '}
            <span>{quantity}장을 구매하시겠습니까?</span>
          </p>
          <button className={modalStyles.confirm} type="button" disabled>구매하기</button>
        </div>
      </dialog>
    </div>
  )
}
