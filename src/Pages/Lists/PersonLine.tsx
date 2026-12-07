import { CSSProperties, useContext } from 'react'
import { PokemonCard } from '../../util/api/pokemonTGC/model/PokemonCard'
import { useStrings } from '../../util/ui/language/LanguageProvider'
import { ListsContext } from '../../util/ui/lists/ListsProvider'
import { ListItem, maxQuantity } from '../../util/ui/lists/ShoppingList'
import styles from './PersonLine.module.scss'
import { ProgressRing } from './ProgressRing'

const personColors = [
  'var(--elementLavender)',
  'var(--elementPeach)',
  'var(--elementBlue)',
  'var(--elementGreen)',
  'var(--elementPink)',
  'var(--elementYellow)',
  'var(--elementBlueVariant)',
  'var(--elementRed)',
  'var(--elementGreenVariant)',
  'var(--elementBeige)'
]

export const personColorAt = (index: number): string => personColors[index % personColors.length]

const initialOf = (name: string): string => [...name.trim()][0]?.toUpperCase() ?? '?'

interface PersonAvatarProps {
  name: string
  color: string
  large?: boolean
}

export function PersonAvatar({ name, color, large = false }: PersonAvatarProps) {
  return (
    <span
      className={large ? `${styles.avatar} ${styles.large}` : styles.avatar}
      style={{ '--personColor': color } as CSSProperties}
      aria-hidden='true'
    >
      {initialOf(name)}
    </span>
  )
}

interface PersonLineProps {
  listId: string
  item: ListItem
  color: string
  readOnly: boolean
  isLastPerson: boolean
  onRemoveCard: () => void
}

export function PersonLine({ listId, item, color, readOnly, isLastPerson, onRemoveCard }: PersonLineProps) {
  const { setQuantity, setBoughtQuantity, removeItem } = useContext(ListsContext)
  const t = useStrings()
  const status = t.personQuantity(item.person, item.boughtQty, item.qty)

  const changeWanted = (next: number) => {
    if (next > 0) {
      setQuantity(listId, item.id, next)
    } else if (isLastPerson) {
      onRemoveCard()
    } else {
      removeItem(listId, item.id)
    }
  }

  return (
    <div className={styles.line}>
      <span className={styles.who} title={status}>
        <ProgressRing value={item.boughtQty} max={item.qty} className={styles.avatarRing}>
          <PersonAvatar name={item.person} color={color} />
        </ProgressRing>
        <span className={styles.name}>{item.person}</span>
      </span>
      {readOnly ? (
        <span className={styles.readOnlyStatus}>
          <span className={styles.readOnlyQuantity}>{`${item.qty}×`}</span>
          <span>{t.boughtOf(item.boughtQty, item.qty)}</span>
        </span>
      ) : (
        <div className={styles.steppers}>
          <Stepper label={t.wantQuantity} owner={item.person} value={item.qty} min={0} max={maxQuantity} onChange={changeWanted} />
          <Stepper
            label={t.bought}
            owner={item.person}
            value={item.boughtQty}
            min={0}
            max={item.qty}
            suffix={`/${item.qty}`}
            onChange={(next) => setBoughtQuantity(listId, item.id, next)}
          />
        </div>
      )}
    </div>
  )
}

interface StepperProps {
  label: string
  owner: string
  value: number
  min: number
  max: number
  suffix?: string
  onChange: (next: number) => void
}

function Stepper({ label, owner, value, min, max, suffix, onChange }: StepperProps) {
  const t = useStrings()
  const groupLabel = `${owner}: ${label}`

  return (
    <div className={styles.stepperField}>
      <span className={styles.stepperLabel}>{label}</span>
      <div className={styles.stepper} role='group' aria-label={groupLabel}>
        <button
          type='button'
          className={styles.stepButton}
          aria-label={`${groupLabel}, ${t.oneLess}`}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
        >
          −
        </button>
        <span className={styles.stepValue} aria-live='polite'>
          {value}
          {suffix != undefined && <span className={styles.stepSuffix}>{suffix}</span>}
        </span>
        <button
          type='button'
          className={styles.stepButton}
          aria-label={`${groupLabel}, ${t.oneMore}`}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
        >
          +
        </button>
      </div>
    </div>
  )
}

interface AddPersonButtonsProps {
  listId: string
  card: PokemonCard
  print?: string
  people: { person: string; color: string }[]
}

export function AddPersonButtons({ listId, card, print, people }: AddPersonButtonsProps) {
  const { addCard } = useContext(ListsContext)
  const t = useStrings()

  return (
    <div className={styles.addPeople} role='group' aria-label={t.addPersonToCard}>
      {people.map(({ person, color }) => (
        <button key={person} type='button' className={styles.addPerson} onClick={() => addCard(listId, card, print, [person], 1)}>
          <span className={styles.addGlyph} aria-hidden='true'>
            +
          </span>
          <PersonAvatar name={person} color={color} />
          <span>{person}</span>
        </button>
      ))}
    </div>
  )
}
