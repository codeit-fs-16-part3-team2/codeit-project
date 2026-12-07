import MemberHeader from '../_components/MemberHeader'
import MemberGuard from '@/features/auth/components/MemberGuard'

export default function MemberLayout({ children }) {
  return (
    <MemberGuard>
      <MemberHeader />
      {children}
    </MemberGuard>
  )
}