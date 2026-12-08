'use client'

import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/shared/queryKeys'
import { getSales } from '../api/sales'

// 내 판매 목록을 조회한다. 필터나 페이지가 바뀌면 자동으로 다시 불러온다.
export function useSales(params = {}) {
  return useQuery({
    queryKey: queryKeys.sales.list(params),
    queryFn: ({ signal }) => getSales(params, { signal }),
    // 페이지나 필터를 바꾸는 동안 이전 목록을 그대로 보여준다.
    placeholderData: (previousData) => previousData,
  })
}
