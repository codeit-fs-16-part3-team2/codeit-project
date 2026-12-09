// backend/prisma/schema.prisma의 NotificationKind 전체와 실제 알림 문구를 사용한다.
const events = [
  { type: 'EXCHANGE_OFFER_RECEIVED', message: '새로운 교환 제안이 도착했습니다.' },
  { type: 'EXCHANGE_APPROVED', message: '교환 제안이 승인되었습니다.' },
  { type: 'EXCHANGE_REJECTED', message: '교환 제안이 거절되었습니다.' },
  { type: 'PURCHASE_COMPLETED', message: '구매가 완료되었습니다.' },
  { type: 'SALE_COMPLETED', message: '판매가 완료되었습니다.' },
  { type: 'SOLD_OUT', message: '판매 중인 포토카드가 품절되었습니다.' },
  { type: 'LISTING_CANCELED', message: '교환을 제안한 판매글이 취소되었습니다.' },
]

// 총 50개. 분·시간·일·주 표시와 1분·1시간·1일·1주 경계 직전을 포함한다.
const agesInSeconds = [
  30, 59, 60, 120, 300, 1800, 3599,
  ...Array.from({ length: 16 }, (_, index) => (index + 1) * 3600),
  86399,
  ...Array.from({ length: 6 }, (_, index) => (index + 1) * 86400),
  604799,
  ...Array.from({ length: 19 }, (_, index) => (index + 7) * 86400),
]

// 요청마다 시각을 바꾸지 않아 페이지 사이에서 같은 알림의 시각이 유지된다.
// 브라우저를 새로고침하면 현재 시각 기준으로 상대 시간 구간을 다시 확인할 수 있다.
const now = Date.now()

export const mockNotifications = agesInSeconds.map((secondsAgo, index) => {
  const createdAt = now - secondsAgo * 1000
  const suffix = String(index + 1).padStart(12, '0')

  return {
    id: `40000000-0000-4000-8000-${suffix}`,
    listingId: `20000000-0000-4000-8000-${suffix}`,
    ...events[index % events.length],
    createdAt: new Date(createdAt).toISOString(),
    // 읽은 알림 17개, 읽지 않은 알림 33개. 읽은 시각은 발생 이후·현재 이전이다.
    readAt: index % 3 === 0
      ? new Date(createdAt + Math.min(60000, secondsAgo * 500)).toISOString()
      : null,
  }
})
