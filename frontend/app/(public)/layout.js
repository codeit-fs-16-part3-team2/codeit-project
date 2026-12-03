import GuestGuard from '@/features/auth/components/GuestGuard'

export default function PublicLayout({ children }) {
  return <GuestGuard>{children}</GuestGuard>
}