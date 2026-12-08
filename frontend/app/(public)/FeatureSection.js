import styles from './page.module.scss'

export default function FeatureSection({ title, accent, children }) {
  return (
    <section className={styles.feature}>
      <h2 className={styles.featureTitle}>
        {title}
        <span className={styles.accent}>{accent}</span>
      </h2>

      <p className={styles.featureText}>{children}</p>
    </section>
  )
}