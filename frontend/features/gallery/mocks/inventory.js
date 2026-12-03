import cards from '../../../../mock/cards.json'

const items = cards.slice(0, 18).map((card, index) => ({
  inventoryId: `inventory-${card.id}`,
  card: {
    id: `card-${card.id}`,
    name: card.name,
    minimumPrice: [4, 2, 3, 0][index % 4],
    grade: card.grade.toUpperCase(),
    genre: card.genre,
    description: card.description,
    imageUrl: card.imageUrl,
    issuedQuantity: 10,
  },
  // 갤러리는 교환 대기 수량도 포함한 visibleQuantity를 표시한다.
  visibleQuantity: index === 0 ? 3 : 2,
  pendingExchangeQuantity: 0,
  availableQuantity: index === 0 ? 3 : 2,
}))

// 수동 화면 확인 시 'empty', 'error'로 바꾼다.
export const inventoryScenario = 'success'

export const inventoryResponses = {
  success: { data: { items, page: 1, pageSize: 20, totalItems: items.length } },
  empty: { data: { items: [], page: 1, pageSize: 20, totalItems: 0 } },
  error: {
    error: {
      code: 'INTERNAL_ERROR',
      message: '보유 카드를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
    },
  },
}
