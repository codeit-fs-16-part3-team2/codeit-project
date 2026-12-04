import { inventoryResponses, inventoryScenario } from '../mocks/inventory'

// 실제 API 연결 시 이 함수 내부를 GET /api/me/inventory 요청으로 교체한다.
export async function getInventory({ page, pageSize }, { signal } = {}) {
  await new Promise((resolve) => setTimeout(resolve, 300))
  signal?.throwIfAborted()

  const response = inventoryResponses[inventoryScenario]

  if (response.error) {
    const error = new Error(response.error.message)
    error.code = response.error.code
    throw error
  }

  const startIndex = (page - 1) * pageSize

  return {
    data: {
      items: response.data.items.slice(startIndex, startIndex + pageSize),
      page,
      pageSize,
      totalItems: response.data.totalItems,
    },
  }
}
