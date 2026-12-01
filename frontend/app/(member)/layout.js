import MemberHeader from '../_components/MemberHeader'

export default function MemberLayout({ children }) {
  return (
    <>
      <MemberHeader />
      {children}
    </>
  )
}
