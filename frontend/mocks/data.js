import cards from '../../mock/cards.json'
import { mockConfig } from './config'

// 난수와 현재 시각을 사용하지 않아 같은 설정이면 항상 같은 목록을 만든다.
// UUID 형식은 백엔드의 복합 커서 검증 규칙과 맞춘다. 실제 DB ID와는 무관하다.
function mockId(prefix, index) {
  return `${prefix}-0000-4000-8000-${String(index + 1).padStart(12, '0')}`
}

// 두 항목씩 같은 시각을 부여해 ID 보조 정렬도 확인할 수 있다.
function mockTimestamp(index) {
  return new Date(Date.UTC(2026, 11, 3) - Math.floor(index / 2) * 60000).toISOString()
}

const mockCards = Array.from({ length: mockConfig.dataSize }, (_, index) => {
  const original = cards[index % cards.length]

  return {
    id: mockId('10000000', index),
    name: original.name,
    minimumPrice: [4, 2, 3, 0][index % 4],
    grade: original.grade.toUpperCase(),
    genre: original.genre,
    description: original.description,
    imageUrl: original.imageUrl,
    issuedQuantity: 10,
  }
})

export const mockListings = mockCards.map((card, index) => {
  const remainingQuantity = [3, 0, 2][index % 3]

  return {
    id: mockId('20000000', index),
    card,
    sellerNickname: '테스트 판매자',
    unitPrice: card.minimumPrice + index % 10,
    remainingQuantity,
    status: remainingQuantity === 0 ? 'SOLD_OUT' : 'ACTIVE',
    createdAt: mockTimestamp(index),
  }
})

export const mockInventory = mockCards.map((card, index) => ({
  inventoryId: mockId('30000000', index),
  card,
  visibleQuantity: 3,
  pendingExchangeQuantity: 0,
  availableQuantity: 3,
  // 정렬용 내부 필드이며 API 응답에서는 제외한다.
  lastAcquiredAt: mockTimestamp(index),
}))
