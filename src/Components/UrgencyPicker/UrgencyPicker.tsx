import { useContext } from 'react'
import { PokemonCard } from '../../util/api/pokemonTGC/model/PokemonCard'
import { urgencies, Urgency } from '../../util/ui/favorites/Favorite'
import { FavoritesContext } from '../../util/ui/favorites/FavoritesProvider'
import { SharedList, SharedListContext } from '../../util/ui/favorites/SharedListContext'
import { useStrings } from '../../util/ui/language/LanguageProvider'
import InfoHint from '../InfoHint/InfoHint'
import styles from './UrgencyPicker.module.scss'

interface UrgencyPickerProps {
  card: PokemonCard
  print?: string
}

const urgencyClassNames: Record<Urgency, string> = {
  asap: styles.asap,
  urgent: styles.urgent,
  normal: styles.normal,
  later: styles.later
}

export function UrgencyPicker({ card, print }: UrgencyPickerProps) {
  const { isFavorite, urgencyOf, setUrgency } = useContext(FavoritesContext)
  const sharedList = useContext(SharedListContext)
  const t = useStrings()
  if (sharedList != undefined) {
    return <OwnerUrgency card={card} print={print} sharedList={sharedList} />
  }
  if (!isFavorite(card.id, print)) {
    return null
  }
  const current = urgencyOf(card.id, print)

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <span className={styles.panelTitle}>{t.purchaseUrgency}</span>
      </div>
      <div className={styles.options} role='radiogroup' aria-label={t.purchaseUrgency}>
        {urgencies.map((urgency) => {
          const isCurrent = urgency == current
          return (
            <button
              key={urgency}
              type='button'
              role='radio'
              aria-checked={isCurrent}
              className={isCurrent ? `${styles.option} ${styles.current} ${urgencyClassNames[urgency]}` : styles.option}
              onClick={() => setUrgency(card.id, print, urgency)}
            >
              {t.urgencies[urgency]}
            </button>
          )
        })}
      </div>
    </section>
  )
}

function OwnerUrgency({ card, print, sharedList }: UrgencyPickerProps & { sharedList: SharedList }) {
  const t = useStrings()
  const current = sharedList.urgencyOf(card.id, print)

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <span className={styles.panelTitle}>{t.purchaseUrgency}</span>
        <InfoHint label={t.priorityInfo}>{t.ownerUrgencyHint(sharedList.ownerName)}</InfoHint>
      </div>
      <div className={styles.options} role='radiogroup' aria-label={t.purchaseUrgency} aria-readonly='true'>
        {urgencies.map((urgency) => {
          const isCurrent = urgency == current
          return (
            <span
              key={urgency}
              role='radio'
              aria-checked={isCurrent}
              aria-disabled='true'
              className={
                isCurrent
                  ? `${styles.option} ${styles.readOnly} ${styles.current} ${urgencyClassNames[urgency]}`
                  : `${styles.option} ${styles.readOnly} ${styles.inactive}`
              }
            >
              {t.urgencies[urgency]}
            </span>
          )
        })}
      </div>
    </section>
  )
}

export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  const t = useStrings()
  if (urgency == 'normal') {
    return null
  }
  return <span className={`${styles.badge} ${urgencyClassNames[urgency]}`}>{t.urgencies[urgency]}</span>
}
