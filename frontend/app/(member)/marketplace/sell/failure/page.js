import SellListingResult from '@/features/marketplace/components/SellListingResult'

// 판매 등록에 실패한 회원의 결과와 재시도 화면을 연다.
export default function SellFailurePage() {
  return <SellListingResult outcome="failure" />
}
