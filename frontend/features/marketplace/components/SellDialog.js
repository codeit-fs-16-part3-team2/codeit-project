'use client'

import { useEffect, useId, useRef } from 'react'
import { useRouter } from 'next/navigation'
import styles from './SellCardPicker.module.scss'

// 원래 회원 화면 위에 모달을 띄우고 닫을 때 사용자가 이동해 온 화면으로 돌아간다.
export default function SellDialog({ children, controls, onBack, isSubmitting = false }) {
  const router = useRouter()
  const dialogRef = useRef(null)
  const titleId = useId()

  // 기본 모달 기능으로 키보드 초점을 모달 안에 두고 배경 조작을 막는다.
  useEffect(function showSellDialog() {
    const dialog = dialogRef.current
    if (!dialog) return

    dialog.showModal()

    // 화면에서 모달이 사라질 때 닫아서 이전에 사용하던 요소에 초점을 돌려준다.
    return function closeSellDialog() {
      dialog.close()
    }
  }, [])

  // 닫기 버튼으로 모달을 닫고 판매 링크를 누르기 전 주소로 돌아간다.
  function handleClose() {
    if (isSubmitting) return

    router.back()
  }

  // Escape도 같은 경로로 닫아 화면과 주소가 함께 돌아가게 한다.
  function handleCancel(event) {
    event.preventDefault()
    handleClose()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className={onBack ? `${styles.dialog} ${styles.detailsDialog}` : styles.dialog}
      onCancel={handleCancel}
    >
      <header className={styles.dialogHeader}>
        {onBack && (
          <button type="button" className={styles.backButton} aria-label="카드 선택으로 돌아가기" onClick={onBack} disabled={isSubmitting}>
            <img src="/marketplace/detail-back.svg" width="24" height="24" alt="" />
          </button>
        )}
        {!onBack && <p className={styles.breadcrumb}>마이갤러리</p>}
        <h1 id={titleId} className={styles.title}>나의 포토카드 판매하기</h1>
        <button type="button" className={styles.closeButton} aria-label="판매 등록 닫기" onClick={handleClose} disabled={isSubmitting}>
          <img src="/marketplace/purchase-close.svg" width="28" height="28" alt="" />
        </button>
      </header>
      {controls}
      <div key={onBack ? 'details' : 'picker'} className={styles.dialogBody}>{children}</div>
    </dialog>
  )
}
