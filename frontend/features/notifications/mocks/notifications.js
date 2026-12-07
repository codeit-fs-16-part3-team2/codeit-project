// API 계약의 message를 그대로 표시한다. type별로 문구를 다시 만들지 않는다.
const notifications = [
  { type: 'SALE_COMPLETED', message: '기머누님이 [RARE | 우리집 앞마당]을 1장 구매했습니다.', secondsAgo: 3600, isRead: false },
  { type: 'EXCHANGE_OFFER_RECEIVED', message: '예진쓰님이 [COMMON | 스페인 여행]의 포토카드 교환을 제안했습니다.', secondsAgo: 3660, isRead: false },
  { type: 'SOLD_OUT', message: '[LEGENDARY | 우리집 앞마당]이 품절되었습니다.', secondsAgo: 7200, isRead: true },
  { type: 'PURCHASE_COMPLETED', message: '[RARE | How Far I’ll Go] 3장을 성공적으로 구매했습니다.', secondsAgo: 86400, isRead: true },
  { type: 'EXCHANGE_APPROVED', message: '예진쓰님과의 [COMMON | 스페인 여행] 포토카드 교환이 성사되었습니다.', secondsAgo: 604800, isRead: true },
  { type: 'EXCHANGE_REJECTED', message: '[RARE | 우리집 앞마당]의 포토카드 교환 제안이 거절되었습니다.', secondsAgo: 2419200, isRead: true },
  { type: 'LISTING_CANCELED', message: '[COMMON | 스페인 여행]의 판매가 취소되어 교환 제안이 종료되었습니다.', secondsAgo: 34560000, isRead: true },
]

// 화면을 처음 열 때마다 상대 시간을 확인할 수 있도록 기준 시각으로부터 생성한다.
export function createNotificationResponse(now = Date.now()) {
  const items = notifications.map(({ type, message, secondsAgo, isRead }, index) => {
    const createdAt = new Date(now - secondsAgo * 1000).toISOString()

    return {
      id: `10000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      listingId: `20000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      type,
      message,
      createdAt,
      readAt: isRead ? new Date(now - (secondsAgo - 60) * 1000).toISOString() : null,
    }
  })

  return {
    data: {
      items,
      page: 1,
      pageSize: 20,
      totalItems: items.length,
      unreadCount: items.filter((item) => item.readAt === null).length,
    },
  }
}
