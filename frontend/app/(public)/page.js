import Link from 'next/link'
import FeatureSection from './FeatureSection'
import LandingImage from './LandingPreviews'
import styles from './page.module.scss'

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
