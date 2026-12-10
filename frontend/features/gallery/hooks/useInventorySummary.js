'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/queryKeys'
import { getInventory } from '../api/inventory'
import { inventoryGrades } from '../constants/inventoryOptions'

// 검색·필터와 관계없이 모든 페이지의 갤러리 표시 수량을 합산한다.
async function getInventorySummary({ signal }) {
  const items = new Map()
  let page = 1

  while (true) {
    const result = await getInventory({ page, pageSize: 50 }, { signal })

    for (const item of result.items) {
      items.set(item.inventoryId, item)
    }

    if (result.items.length === 0 || result.page * result.pageSize >= result.totalItems) {
      break
    }

    page = result.page + 1
  }

  const gradeQuantities = Object.fromEntries(inventoryGrades.map((grade) => [grade, 0]))
  let totalQuantity = 0

  for (const item of items.values()) {
    totalQuantity += item.visibleQuantity
    gradeQuantities[item.card.grade] += item.visibleQuantity
  }

  return { totalQuantity, gradeQuantities }
}

export function useInventorySummary() {
  return useQuery({
    queryKey: queryKeys.inventory.summary,
    queryFn: getInventorySummary,
    staleTime: 30_000,
    retry: false,
  })
}
