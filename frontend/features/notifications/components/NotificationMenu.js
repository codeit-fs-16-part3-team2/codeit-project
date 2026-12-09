'use client'

import { useId, useRef, useState } from 'react'
import { useMe } from '@/features/auth/hooks/useMe'
import { useNotifications } from '../hooks/useNotifications'
import NotificationPanel from './NotificationPanel'
import styles from './NotificationMenu.module.scss'

// 헤더의 빨간 점과 패널이 같은 알림 데이터를 사용한다.
export default function NotificationMenu() {
  const panelId = useId()
  const triggerRef = useRef(null)
  const [isOpen, setIsOpen] = useState(false)
  const { me } = useMe()
  const { data, isPending, isError, isFetching, refetch } = useNotifications({ enabled: !!me })
  const unreadCount = me ? data?.unreadCount : undefined

  function handleToggle() {
    if (!me) return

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
        disabled={!me}
        onClick={handleToggle}
      >
        <span className={styles.icon} aria-hidden="true">
          <span className={styles.bell} />
        </span>
        {unreadCount > 0 && <span className={styles.dot} aria-hidden="true" />}
      </button>
      {isOpen && me && (
        <NotificationPanel
          id={panelId}
          notifications={data?.items ?? []}
          isPending={isPending}
          isError={isError}
          isFetching={isFetching}
          onRetry={() => refetch({ cancelRefetch: false })}
          triggerRef={triggerRef}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  )
}
