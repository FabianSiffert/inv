import { CardBackIcon } from '../../Header/Title/ModeIcons'
import styles from './CardsLoader.module.scss'

const cardCount = 3

export default function CardsLoader() {
  return (
    <div className={styles.loader} role='status'>
      {Array.from({ length: cardCount }, (_, index) => (
        <span key={index} className={styles.card}>
          <CardBackIcon />
        </span>
      ))}
    </div>
  )
}
