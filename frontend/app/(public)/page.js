import Link from 'next/link'
import FeatureSection from './FeatureSection'
import LandingImage from './LandingPreviews'
import styles from './page.module.scss'

//검색 결과와 공유 미리보기에 보이는 정보다.
export const metadata = {
  title: '최애 포토카드 거래, 교환',
  description:
    '구하기 어려웠던 나의 최애 포토카드를 포인트로 사고팔고 교환하세요. 알림과 랜덤 상자로 더 빠르고 재미있게 거래할 수 있어요',
  openGraph: {
    title: '최애의포토 | 최애 포토카드 거래,교환',
    description: '포인트로 안전하게 거래하고, 랜덤 상자로 포인트까지 받아 보세요',
    type: 'website',
    locale: 'ko_KR',
    siteName: '최애의포토',
    url: '/',
    images: [
      {
        url: '/landing/hero-lg.png',
        width: 1917,
        height: 765,
        alt: '최애의포토 - 구하기 어려웠던 나의 최애가 여기에!',
      },
    ],
  },
}

export default function HomePage() {
  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <p className={styles.heroBrand}>
          최애<span className={styles.accent}>의</span>포토
        </p>
        <h1 className={styles.heroTitle}>
          구하기 어려웠던
          <br />
          <span className={styles.accent}>나의 최애</span>가 여기에!
        </h1>
        <Link href="/login" className={styles.cta}>
          최애 찾으러 가기
        </Link>
        <LandingImage name="hero" />
      </section>

      <FeatureSection name="trade" title="포인트로 안전하게 거래하세요">
        내 포토카드를 포인트로 팔고, 원하는 포토카드를 포인트로 안전하게 교환하세요
      </FeatureSection>

      <FeatureSection name="notifications" title="알림으로 보다 빨라진 거래">
        교환 제안부터 판매 완료까지, 실시간 알림으로 놓치지 마세요
      </FeatureSection>

      <FeatureSection name="rewards" title="랜덤 상자로 포인트 받자!">
        한 시간마다 주어지는 랜덤 상자를 열고, 포인트를 획득하세요
      </FeatureSection>

      <section className={styles.footerCta}>
        <div className={styles.footerCard} aria-hidden="true" />
        <h2 className={styles.footerTitle}>나의 최애를 지금 찾아보세요!</h2>
        <Link href="/login" className={styles.cta}>
          최애 찾으러 가기
        </Link>
      </section>
    </main>
  )
}
