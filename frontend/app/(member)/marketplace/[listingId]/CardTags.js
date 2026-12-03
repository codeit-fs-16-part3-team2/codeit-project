import styles from './page.module.scss'

// 카드의 등급과 장르를 표시하고, 둘 다 있을 때 구분선을 넣는다.
export default function CardTags({ grade, genre }) {
  return (
    <div className={styles.tags}>
      {grade && <span className={styles.grade} data-grade={grade}>{grade}</span>}
      {grade && genre && <span className={styles.tagDivider} aria-hidden="true">|</span>}
      {genre && <span>{genre}</span>}
    </div>
  )
}
