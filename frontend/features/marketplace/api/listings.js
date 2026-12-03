import { listingResponses, listingScenario } from '../mocks/listings'

// 실제 API 연결 시 이 함수 내부를 GET /api/listings 요청으로 교체한다.
export async function getListings({ limit }, { signal } = {}) {
  await new Promise((resolve) => setTimeout(resolve, 300))
  signal?.throwIfAborted()

  const response = listingResponses[listingScenario]

  if (response.error) {
    const error = new Error(response.error.message)
    error.code = response.error.code
    throw error
  }

  // P0는 최신순 첫 묶음만 조회한다. 정렬 조작·다음 묶음 조회는 P1 범위다.
  return {
    data: {
      items: response.data.items.slice(0, limit),
      nextCursor: response.data.nextCursor,
    },
  }
}
