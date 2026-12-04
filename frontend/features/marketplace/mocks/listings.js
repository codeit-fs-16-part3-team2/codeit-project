import cards from '../../../../mock/cards.json'

// 기존 Mock의 이미지·카드 정보만 재사용하고, 가격·수량은 API 계약에 맞춘 시연 값이다.
const items = cards.slice(0, 18).map((card, index) => {
  const minimumPrice = [4, 2, 3, 0][index % 4]
  const remainingQuantity = [3, 0, 2][index % 3]

  return {
    id: `listing-${card.id}`,
    card: {
      id: `card-${card.id}`,
      name: card.name,
      minimumPrice,
      grade: card.grade.toUpperCase(),
      genre: card.genre,
      description: card.description,
      imageUrl: card.imageUrl,
      issuedQuantity: 10,
    },
    sellerNickname: '시드판매자',
    unitPrice: minimumPrice,
    remainingQuantity,
    status: remainingQuantity === 0 ? 'SOLD_OUT' : 'ACTIVE',
    createdAt: new Date(Date.UTC(2026, 11, 3, 0, -index)).toISOString(),
  }
})

// 수동 화면 확인 시 'empty', 'error'로 바꾼다. 환경 변수와 사용자 화면에는 노출하지 않는다.
export const listingScenario = 'success'

export const listingResponses = {
  success: { data: { items, nextCursor: null } },
  empty: { data: { items: [], nextCursor: null } },
  error: {
    error: {
      code: 'INTERNAL_ERROR',
      message: '판매 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
    },
  },
}
