'use client'

import { useId, useRef, useState } from 'react'
import { createNotificationResponse } from '../mocks/notifications'
import NotificationPanel from './NotificationPanel'
import styles from './NotificationMenu.module.scss'

// 헤더의 빨간 점과 패널이 같은 알림 데이터를 사용한다.
export default function NotificationMenu() {
  const panelId = useId()
  const triggerRef = useRef(null)
  const [isOpen, setIsOpen] = useState(false)
  const [notifications] = useState(() => createNotificationResponse().data)

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-label={`알림${notifications.unreadCount > 0 ? `, 읽지 않은 알림 ${notifications.unreadCount}개` : ', 읽지 않은 알림 없음'}`}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className={styles.icon} aria-hidden="true">
          <span className={styles.bell} />
        </span>
        {notifications.unreadCount > 0 && <span className={styles.dot} aria-hidden="true" />}
      </button>
      {isOpen && (
        <NotificationPanel
          id={panelId}
          notifications={notifications.items}
          triggerRef={triggerRef}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  )
}
