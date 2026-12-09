'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { formatRelativeTime } from '../utils/formatRelativeTime'
import { getNotificationHref } from '../utils/getNotificationHref'
import styles from './NotificationPanel.module.scss'

// 같은 목록을 PC·태블릿에서는 드롭다운, 모바일에서는 전체 화면으로 보여준다.
export default function NotificationPanel({
  id,
  notifications,
  onRead,
  isReading,
  readError,
  isPending,
  isError,
  isFetching,
  isFetchingNextPage,
  isFetchNextPageError,
  hasNextPage,
  fetchNextPage,
  onRetry,
  triggerRef,
  onClose,
}) {
  const dialogRef = useRef(null)
  const listRef = useRef(null)
  const sentinelRef = useRef(null)
  const now = Date.now()

  useEffect(() => {
    const dialog = dialogRef.current
    // NotificationPanel.module.scss의 $breakpoint-tablet(768px)과 맞춘다.
    const tabletViewport = window.matchMedia('(min-width: 768px)')
    let previousOverflow
    let isBodyScrollLocked = false

    function updatePosition() {
      // 모바일 전체 화면에서만 배경을 잠그고, 드롭다운에서는 페이지 스크롤바를 유지한다.
      if (!tabletViewport.matches && !isBodyScrollLocked) {
        previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        isBodyScrollLocked = true
      } else if (tabletViewport.matches && isBodyScrollLocked) {
        document.body.style.overflow = previousOverflow
        isBodyScrollLocked = false
      }

      const rect = triggerRef.current.getBoundingClientRect()
      dialog.style.setProperty('--notification-top', `${rect.bottom + 4}px`)
      dialog.style.setProperty('--notification-right', `${Math.max(20, window.innerWidth - rect.right)}px`)
    }

    updatePosition()
    dialog.showModal()
    window.addEventListener('resize', updatePosition)

    return () => {
      window.removeEventListener('resize', updatePosition)
      if (isBodyScrollLocked) {
        document.body.style.overflow = previousOverflow
      }
      dialog.close()
      triggerRef.current?.focus({ preventScroll: true })
    }
  }, [triggerRef])

  useEffect(() => {
    const root = listRef.current
    const target = sentinelRef.current

    if (!root || !target || !hasNextPage || isFetching || isError || isFetchNextPageError) {
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          void fetchNextPage({ cancelRefetch: false })
        }
      },
      {
        root,
        rootMargin: '0px 0px 80px 0px',
      },
    )

    observer.observe(target)

    return () => observer.disconnect()
  }, [hasNextPage, isFetching, isError, isFetchNextPageError, fetchNextPage])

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
      <div ref={listRef} className={styles.scrollArea} aria-busy={isFetching}>
        {readError && (
          <p className={styles.error} role="alert">
            알림을 읽음 처리하지 못했어요. 알림을 다시 선택해 주세요.
          </p>
        )}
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
          <>
            <ul className={styles.list}>
              {notifications.map((notification) => {
                const isUnread = notification.readAt === null
                const href = getNotificationHref(notification.type)
                const relativeTime = formatRelativeTime(notification.createdAt, now)
                const content = (
                  <>
                    <span className={styles.srOnly}>{isUnread ? '읽지 않은 알림. ' : '읽은 알림. '}</span>
                    <span className={styles.message}>{notification.message}</span>
                    <time className={styles.time} dateTime={relativeTime ? notification.createdAt : undefined}>
                      {relativeTime}
                    </time>
                  </>
                )

                return (
                  <li key={notification.id} className={`${styles.item} ${isUnread ? styles.unread : ''}`}>
                    {href ? (
                      <Link
                        href={href}
                        className={styles.itemLink}
                        onClick={() => onRead(notification)}
                        onNavigate={onClose}
                      >
                        {content}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className={`${styles.itemLink} ${styles.itemButton}`}
                        aria-disabled={isReading(notification.id) && isUnread}
                        onClick={() => onRead(notification)}
                      >
                        {content}
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
            {hasNextPage && <div ref={sentinelRef} className={styles.sentinel} aria-hidden="true" />}
            {isFetchingNextPage && (
              <p className={styles.status} role="status">다음 알림을 불러오고 있어요.</p>
            )}
            {isFetchNextPageError && (
              <div className={styles.error} role="alert">
                <p>다음 알림을 불러오지 못했어요.</p>
                <button
                  type="button"
                  className={styles.retry}
                  disabled={isFetching || !hasNextPage}
                  onClick={() => {
                    if (!isFetching && hasNextPage) {
                      void fetchNextPage({ cancelRefetch: false })
                    }
                  }}
                >
                  {isFetchingNextPage ? '불러오는 중...' : '다시 시도'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </dialog>
  )
}
