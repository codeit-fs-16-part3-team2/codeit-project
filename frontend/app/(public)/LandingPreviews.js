import styles from './page.module.scss'

const artwork = {
  hero: { lg: [1917, 765], md: [744, 352], sm: [375, 199] },
  trade: { lg: [1920, 800], md: [744, 707], sm: [375, 440] },
  notifications: { lg: [1920, 800], md: [744, 776], sm: [375, 519] },
  rewards: { lg: [1920, 900], md: [744, 667], sm: [375, 390] },
}

export default function LandingImage({ name }) {
  const { lg, md, sm } = artwork[name]
  const imagePath = '/landing/' + name

  return (
    <picture className={styles.artwork}>
      <source media="(min-width: 1024px)" srcSet={imagePath + '-lg.png'} width={lg[0]} height={lg[1]} />
      <source media="(min-width: 768px)" srcSet={imagePath + '-md.png'} width={md[0]} height={md[1]} />
      <img
        src={imagePath + '-sm.png'}
        width={sm[0]}
        height={sm[1]}
        alt=""
        loading={name === 'hero' ? 'eager' : 'lazy'}
        decoding="async"
      />
    </picture>
  )
}
