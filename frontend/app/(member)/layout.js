import MemberHeader from '../_components/MemberHeader'
import MemberGuard from '@/features/auth/components/MemberGuard'

// 회원 화면을 유지하면서 판매 등록 주소에 해당하는 모달을 함께 표시한다.
export default function MemberLayout({ children, sellModal }) {
  return (
    <MemberGuard>
      <MemberHeader />
      {children}
      {sellModal}
    </MemberGuard>
  )
}
