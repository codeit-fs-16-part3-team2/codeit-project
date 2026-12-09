// docs/api.md 및 백엔드 photo-card.constants.js의 갤러리 허용 값.
export const inventoryGrades = ['COMMON', 'RARE', 'SUPER RARE', 'LEGENDARY']
export const inventoryGenres = ['앨범', '특전', '팬싸', '시즌그리팅', '팬미팅', '콘서트', 'MD', '콜라보', '팬클럽', '기타']

export const inventorySortOptions = [
  { value: 'newest', label: '최근 획득순' },
  { value: 'oldest', label: '오래된 획득순' },
]

// 갤러리는 grade와 genre를 함께 적용할 수 있다.
export function readInventoryOptions(searchParams) {
  const grade = searchParams.get('grade')
  const genre = searchParams.get('genre')
  const sort = searchParams.get('sort')

  return {
    grade: inventoryGrades.includes(grade) ? grade : undefined,
    genre: inventoryGenres.includes(genre) ? genre : undefined,
    sort: inventorySortOptions.some((option) => option.value === sort) ? sort : 'newest',
  }
}
