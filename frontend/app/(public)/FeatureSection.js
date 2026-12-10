import LandingImage from './LandingPreviews'
import styles from './page.module.scss'

export default function FeatureSection({ name, title, children }) {
  return (
    <section>
      <div className={styles.screenReaderText}>
        <h2>{title}</h2>
        <p>{children}</p>
      </div>
      <LandingImage name={name} />
    </section>
  )
}
