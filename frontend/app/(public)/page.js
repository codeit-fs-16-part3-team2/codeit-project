import Link from 'next/link'


export default function HomePage() {
  return (
    <main>
      <h1>최애의 포토</h1>
      <p>아이돌 포토카드를 모으고 교환하세요.</p>

      <nav>
        <Link href="/login">로그인</Link>
        <Link href="/signup">회원가입</Link>
      </nav>
    </main>
  )
}