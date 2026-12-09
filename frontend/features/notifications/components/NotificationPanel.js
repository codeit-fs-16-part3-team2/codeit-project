'use client'

import { useEffect, useRef } from 'react'
import { formatRelativeTime } from '../utils/formatRelativeTime'
import styles from './NotificationPanel.module.scss'

// 같은 목록을 PC·태블릿에서는 드롭다운, 모바일에서는 전체 화면으로 보여준다.
export default function NotificationPanel({
  id,
  notifications,
  isPending,
  isError,
  isFetching,
  onRetry,
  triggerRef,
  onClose,
}) {
  const dialogRef = useRef(null)
  const now = Date.now()

  useEffect(() => {
    const dialog = dialogRef.current
    const previousOverflow = document.body.style.overflow

    function updatePosition() {
      const rect = triggerRef.current.getBoundingClientRect()
      dialog.style.setProperty('--notification-top', `${rect.bottom + 4}px`)
      dialog.style.setProperty('--notification-right', `${Math.max(20, window.innerWidth - rect.right)}px`)
    }

    document.body.style.overflow = 'hidden'
    updatePosition()
    dialog.showModal()
    window.addEventListener('resize', updatePosition)

    return () => {
      window.removeEventListener('resize', updatePosition)
      document.body.style.overflow = previousOverflow
      dialog.close()
      triggerRef.current?.focus({ preventScroll: true })
    }
  }, [triggerRef])

  function handleBackdropClick(event) {
    if (event.target !== event.currentTarget) return

    const rect = event.currentTarget.getBoundingClientRect()
    const { clientX, clientY } = event
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
      onClose()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      id={id}
      className={styles.panel}
      aria-label="알림"
      onClick={handleBackdropClick}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <header className={styles.mobileHeader}>
        <button type="button" className={styles.back} aria-label="알림 닫기" onClick={onClose}>
          <img src="/marketplace/detail-back.svg" width="24" height="24" alt="" />
        </button>
        <h2>알림</h2>
      </header>
      {isError && (
        <div className={styles.error} role="alert">
          <p>알림을 불러오지 못했어요. 다시 시도해 주세요.</p>
          <button type="button" className={styles.retry} disabled={isFetching} onClick={onRetry}>
            {isFetching ? '불러오는 중...' : '다시 시도'}
          </button>
        </div>
      )}
      {isPending && (
        <p className={styles.empty} role="status">알림을 불러오고 있어요.</p>
      )}
      {!isPending && !isError && notifications.length === 0 && (
        <p className={styles.empty} role="status">아직 받은 알림이 없어요.</p>
      )}
      {!isPending && notifications.length > 0 && (
        <ul className={styles.list} aria-busy={isFetching}>
          {notifications.map((notification) => {
            const isUnread = notification.readAt === null

            return (
              <li key={notification.id} className={`${styles.item} ${isUnread ? styles.unread : ''}`}>
                <span className={styles.srOnly}>{isUnread ? '읽지 않은 알림. ' : '읽은 알림. '}</span>
                <span className={styles.message}>{notification.message}</span>
                <time className={styles.time} dateTime={notification.createdAt}>
                  {formatRelativeTime(notification.createdAt, now)}
                </time>
              </li>
            )
          })}
        </ul>
      )}
    </dialog>
  )
}
