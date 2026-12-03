import { useRef, useState } from 'react'
import styles from './page.module.scss'
import confirmationStyles from './PurchaseConfirmation.module.scss'

// 판매 내리기 확인창을 열고, 확정한 경우에만 판매 취소를 요청한다.
export default function ListingTakeDownDialog({ onTakeDown }) {
  const dialogRef = useRef(null)
  const [error, setError] = useState(null)

  // 이전 오류를 지우고 확인창을 연다.
  function openConfirmation() {
    const dialog = dialogRef.current
    if (!dialog || dialog.open) return

    setError(null)
    dialog.showModal()
  }

  // 확인창을 닫고 판매 상태는 그대로 둔다.
  function closeConfirmation() {
    dialogRef.current?.close()
  }

  // 취소가 성공하면 모달을 닫고, 실패하면 확인창 안에서 이유를 안내한다.
  function confirmTakeDown() {
    if (!dialogRef.current?.open) return

    const response = onTakeDown()
    if (response.error) {
      setError(response.error.message)
      return
    }

    closeConfirmation()
  }

  return (
    <>
      <button type="button" className={styles.takeDownButton} aria-haspopup="dialog" onClick={openConfirmation}>
        판매 내리기
      </button>
      <dialog
        ref={dialogRef}
        className={confirmationStyles.dialog}
        aria-labelledby="take-down-title"
        aria-describedby="take-down-description"
      >
        <div className={confirmationStyles.panel}>
          <button
            type="button"
            className={confirmationStyles.close}
            aria-label="판매 내리기 확인 닫기"
            onClick={closeConfirmation}
          >
            <picture>
              <source media="(min-width: 1024px)" srcSet="/marketplace/purchase-close-large.svg" />
              <img src="/marketplace/purchase-close.svg" alt="" />
            </picture>
          </button>
          <h2 id="take-down-title">포토카드 판매 내리기</h2>
          <p id="take-down-description" className={confirmationStyles.description}>
            정말로 판매를 내리시겠습니까?
          </p>
          {error && <p role="alert">{error}</p>}
          <button type="button" className={confirmationStyles.confirm} onClick={confirmTakeDown}>
            판매 내리기
          </button>
        </div>
      </dialog>
    </>
  )
}
