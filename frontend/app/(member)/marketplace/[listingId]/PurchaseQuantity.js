'use client'

import { useState } from 'react'
import styles from './page.module.scss'

export default function PurchaseQuantity({ unitPrice, remainingQuantity }) {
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
      <button className={styles.purchaseButton} type="button" disabled>포토카드 구매하기</button>
    </div>
  )
}
