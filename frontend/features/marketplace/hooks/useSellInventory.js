'use client'

import { useQuery } from '@tanstack/react-query'
import { getInventory } from '@/features/gallery/api/inventory'
import { queryKeys } from '@/shared/queryKeys'

// 검색과 필터가 전체 보유 카드에 적용되도록 마지막 페이지까지 모은다.
async function getSellInventory({ signal }) {
  const items = new Map()
  let page = 1

  while (true) {
    const result = await getInventory({ page, pageSize: 50 }, { signal })

    for (const item of result.items) {
      items.set(item.inventoryId, item)
    }

    if (result.items.length === 0 || result.page * result.pageSize >= result.totalItems) {
      return [...items.values()]
    }

    page = result.page + 1
  }
}

// 판매 등록용 보유 목록을 조회하고 마이 갤러리와 같은 캐시 갱신 범위를 사용한다.
export function useSellInventory() {
  return useQuery({
    queryKey: queryKeys.inventory.sell,
    queryFn: getSellInventory,
    retry: false,
  })
}
