import Link from 'next/link'

export default function MemberHeader() {
  return (
    <header>
      <nav aria-label="회원 메뉴">
        <ul>
          <li><Link href="/marketplace">마켓플레이스</Link></li>
          <li><Link href="/my-gallery">마이 갤러리</Link></li>
          <li><Link href="/my-sales">나의 판매 포토카드</Link></li>
        </ul>
      </nav>
    </header>
  )
}
