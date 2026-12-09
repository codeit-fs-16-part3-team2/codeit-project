'use client'

import { useId, useRef, useState } from 'react'
import { useNotifications } from '../hooks/useNotifications'
import { useReadNotification } from '../hooks/useReadNotification'
import NotificationPanel from './NotificationPanel'
import styles from './NotificationMenu.module.scss'

// 헤더의 숫자 배지와 패널이 같은 알림 데이터를 사용한다.
export default function NotificationMenu({ userId }) {
  const panelId = useId()
  const triggerRef = useRef(null)
  const [isOpen, setIsOpen] = useState(false)
  const {
    data,
    isPending,
    isError,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useNotifications(userId)
  const { readNotification, isReading, error: readError } = useReadNotification(userId)
  const items = data?.pages.flatMap((page) => page.items) ?? []
  const notifications = [...new Map(items.map((item) => [item.id, item])).values()]
  const unreadCount = userId ? data?.pages[0]?.unreadCount : undefined

  function handleToggle() {
    if (!userId) return

    if (!isOpen) {
      // 이미 조회 중이면 같은 요청을 사용한다.
      void refetch({ cancelRefetch: false })
    }
    setIsOpen(!isOpen)
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-label={unreadCount === undefined ? '알림' : `알림, 읽지 않은 알림 ${unreadCount}개`}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        disabled={!userId}
        onClick={handleToggle}
      >
        <span className={styles.icon} aria-hidden="true">
          <span className={styles.bell} />
        </span>
        {unreadCount > 0 && (
          <span className={styles.badge} aria-hidden="true">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>
      {readError && !isOpen && (
        <div className={styles.readError} role="alert">
          <p>알림을 읽음 처리하지 못했어요. 알림을 다시 열어 선택해 주세요.</p>
          <button type="button" onClick={handleToggle}>알림 다시 열기</button>
        </div>
      )}
      {isOpen && userId && (
        <NotificationPanel
          id={panelId}
          notifications={notifications}
          onRead={readNotification}
          isReading={isReading}
          readError={readError}
          isPending={isPending}
          isError={isError && !isFetchNextPageError}
          isFetching={isFetching}
          isFetchingNextPage={isFetchingNextPage}
          isFetchNextPageError={isFetchNextPageError}
          hasNextPage={hasNextPage}
          fetchNextPage={fetchNextPage}
          onRetry={() => refetch({ cancelRefetch: false })}
          triggerRef={triggerRef}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  )
}
