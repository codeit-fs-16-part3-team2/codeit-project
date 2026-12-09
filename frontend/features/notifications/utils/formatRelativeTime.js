import { format, register } from 'timeago.js'

const locale = 'notification-ko'
const dayInSeconds = 24 * 60 * 60
const yearInSeconds = 365 * dayInSeconds
const monthInSeconds = yearInSeconds / 12
const units = ['초', '분', '시간', '일', '주일', '개월', '년']

// timeago.js의 월·년 환산을 유지하고 브리프의 '방금 전', 4주부터의 개월 표시를 적용한다.
register(locale, (number, index, totalSeconds) => {
  let message

  if (totalSeconds < 60) {
    message = '방금 전'
  } else if (totalSeconds >= 28 * dayInSeconds && totalSeconds < yearInSeconds) {
    // 반복 나눗셈의 소수점 오차로 정확히 11개월이 10개월로 내려가는 것을 피한다.
    message = `${Math.max(1, Math.floor(totalSeconds / monthInSeconds))}개월 전`
  } else if (totalSeconds >= yearInSeconds) {
    message = `${Math.floor(totalSeconds / yearInSeconds)}년 전`
  } else {
    message = `${number}${units[Math.floor(index / 2)]} 전`
  }

  return [message, message]
})

// 기준 시각을 받을 수 있어 경계값을 일정한 시각으로 확인할 수 있다.
export function formatRelativeTime(createdAt, now = Date.now()) {
  if (typeof createdAt !== 'string' || !createdAt.trim()) return ''

  const date = new Date(createdAt)
  const relativeDate = new Date(now)

  if (Number.isNaN(date.getTime()) || Number.isNaN(relativeDate.getTime())) return ''
  if (date > relativeDate) return '방금 전'

  return format(date, locale, { relativeDate })
}
