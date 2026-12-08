import GuestGuard from '@/features/auth/components/GuestGuard'
import GuestHeader from '../_components/GuestHeader'

export default function PublicLayout({ children }) {
  return (
    <GuestGuard>
      <GuestHeader />
      {children}
    </GuestGuard>
  )
}