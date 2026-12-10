'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/queryKeys'
import { getSales } from '../api/sales'

// 판매 중인 잔여 수량과 대기 중인 교환 제안을 검색·필터와 별도로 집계한다.
async function getSalesSummary({ signal }) {
  const items = new Map()
  let page = 1

  while (true) {
    const result = await getSales({ soldOut: false, page, pageSize: 50 }, { signal })

    for (const item of result.items) {
      const key = item.method === 'EXCHANGE' ? `offer:${item.offerId}` : `listing:${item.listingId}`
      items.set(key, item)
    }

    if (result.items.length === 0 || result.page * result.pageSize >= result.totalItems) {
      break
    }

    page = result.page + 1
  }

  const gradeQuantities = {}
  let totalQuantity = 0

  for (const { card, quantity } of items.values()) {
    totalQuantity += quantity
    gradeQuantities[card.grade] = (gradeQuantities[card.grade] ?? 0) + quantity
  }

  return { totalQuantity, gradeQuantities }
}

export function useSalesSummary() {
  return useQuery({
    queryKey: queryKeys.sales.summary,
    queryFn: getSalesSummary,
    staleTime: 30_000,
    retry: false,
  })
}
