import { useRef, useState } from 'react'
import { ApiError } from '@/shared/api/client'
import styles from './page.module.scss'
import confirmationStyles from './PurchaseConfirmation.module.scss'

// 판매 내리기 확인창을 열고, 확정한 경우에만 판매 취소를 요청한다.
export default function ListingTakeDownDialog({ onTakeDown }) {
  const dialogRef = useRef(null)
  const submittingRef = useRef(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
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
    if (submittingRef.current) return

    dialogRef.current?.close()
  }

  // 취소 요청 중에는 Esc로 확인창을 닫을 수 없게 한다.
  function handleCancel(event) {
    if (submittingRef.current) event.preventDefault()
  }

  // 중복 요청을 막고, 취소에 실패하면 확인창을 유지한 채 이유를 안내한다.
  async function confirmTakeDown() {
    if (submittingRef.current || !dialogRef.current?.open) return

    submittingRef.current = true
    setIsSubmitting(true)
    setError(null)

    try {
      const response = await onTakeDown()
      if (response?.error) {
        setError(response.error.message)
        return
      }
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : '판매를 내리지 못했어요. 다시 시도해 주세요.')
      return
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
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
        onCancel={handleCancel}
      >
        <div className={confirmationStyles.panel}>
          <button
            type="button"
            className={confirmationStyles.close}
            aria-label="판매 내리기 확인 닫기"
            disabled={isSubmitting}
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
          <button type="button" className={confirmationStyles.confirm} onClick={confirmTakeDown} disabled={isSubmitting}>
            {isSubmitting ? '판매 내리는 중…' : '판매 내리기'}
          </button>
        </div>
      </dialog>
    </>
  )
}
