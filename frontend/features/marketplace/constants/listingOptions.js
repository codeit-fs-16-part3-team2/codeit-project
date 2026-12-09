// docs/api.md 및 백엔드 photo-card.constants.js의 허용 값.
export const listingGrades = ['COMMON', 'RARE', 'SUPER RARE', 'LEGENDARY']
export const listingGenres = ['앨범', '특전', '팬싸', '시즌그리팅', '팬미팅', '콘서트', 'MD', '콜라보', '팬클럽', '기타']

export const listingSortOptions = [
  { value: 'newest', label: '최신 등록순' },
  { value: 'oldest', label: '오래된 등록순' },
  { value: 'priceAsc', label: '낮은 가격순' },
  { value: 'priceDesc', label: '높은 가격순' },
]

// URL 직접 진입에서도 지원되는 필터 한 쌍과 정렬만 API에 전달한다.
export function readListingOptions(searchParams) {
  const filterBy = searchParams.get('filterBy')
  const filterValue = searchParams.get('filterValue')?.trim()
  const sort = searchParams.get('sort')
  const validFilter =
    (filterBy === 'grade' && listingGrades.includes(filterValue)) ||
    (filterBy === 'genre' && listingGenres.includes(filterValue)) ||
    (filterBy === 'description' && Boolean(filterValue)) ||
    (filterBy === 'soldOut' && ['true', 'false'].includes(filterValue))

  return {
    filterBy: validFilter ? filterBy : undefined,
    filterValue: validFilter ? filterValue : undefined,
    sort: listingSortOptions.some((option) => option.value === sort) ? sort : 'newest',
  }
}
