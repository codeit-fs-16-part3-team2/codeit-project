import { redirect } from 'next/navigation'

// 판매 등록 주소를 새로고침하거나 직접 열면 마켓플레이스로 돌아간다.
export default function SellPage() {
  redirect('/marketplace')
}
