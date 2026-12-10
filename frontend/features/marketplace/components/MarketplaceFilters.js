import ListFilters from '../../../shared/components/ListFilters'
import { listingGrades, listingGenres } from '../constants/listingOptions'

const groups = [
  { key: 'grade', label: '등급', options: listingGrades.map((value) => ({ value, label: value })) },
  { key: 'genre', label: '장르', options: listingGenres.map((value) => ({ value, label: value })) },
  {
    key: 'soldOut',
    label: '매진 여부',
    options: [
      { value: 'false', label: '판매 중' },
      { value: 'true', label: '판매 완료' },
    ],
  },
  { key: 'description', label: '설명', inputLabel: '설명에 포함할 내용' },
]

export default function MarketplaceFilters({ filterBy, filterValue, onFilterChange }) {
  function handleChange(values) {
    const [key, value] = Object.entries(values)[0] ?? []
    onFilterChange(key, value)
  }

  return (
    <ListFilters
      groups={groups}
      values={filterBy ? { [filterBy]: filterValue } : {}}
      onChange={handleChange}
      single
    />
  )
}
