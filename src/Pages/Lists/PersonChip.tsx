import { CSSProperties, useCallback, useContext, useRef, useState } from 'react'
import { PokemonCard } from '../../util/api/pokemonTGC/model/PokemonCard'
import { useStrings } from '../../util/ui/language/LanguageProvider'
import { ListsContext } from '../../util/ui/lists/ListsProvider'
import { ListItem, maxQuantity } from '../../util/ui/lists/ShoppingList'
import { useDismissable } from '../../util/ui/useDismissable'
import styles from './PersonChip.module.scss'
import { CheckGlyph, ProgressRing } from './ProgressRing'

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

const usePopover = () => {
  const [isOpen, setOpen] = useState(false)
  const wrapperRef = useRef<HTMLSpanElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismissable(isOpen, close, wrapperRef, triggerRef)
  return { isOpen, toggle: () => setOpen((previous) => !previous), close, wrapperRef, triggerRef }
}

interface PersonChipProps {
  listId: string
  item: ListItem
  color: string
  readOnly: boolean
}

export function PersonChip({ listId, item, color, readOnly }: PersonChipProps) {
  const t = useStrings()
  const { isOpen, toggle, wrapperRef, triggerRef } = usePopover()
  const label = t.personQuantity(item.person, item.boughtQty, item.qty)
  const isDone = item.boughtQty >= item.qty
  const content = (
    <>
      <ProgressRing value={item.boughtQty} max={item.qty} className={styles.avatarRing}>
        <PersonAvatar name={item.person} color={color} />
      </ProgressRing>
      <span className={styles.count}>{item.boughtQty > 0 && !isDone ? `${item.boughtQty}/${item.qty}` : `${item.qty}×`}</span>
      {isDone && <CheckGlyph />}
    </>
  )

  if (readOnly) {
    return (
      <span className={`${styles.chip} ${styles.readOnly}`} title={label} aria-label={label}>
        {content}
      </span>
    )
  }

  return (
    <span className={styles.wrapper} ref={wrapperRef}>
      <button
        ref={triggerRef}
        type='button'
        className={styles.chip}
        title={label}
        aria-label={label}
        aria-expanded={isOpen}
        onClick={toggle}
      >
        {content}
      </button>
      {isOpen && <QuantityPopover listId={listId} item={item} color={color} />}
    </span>
  )
}

interface QuantityPopoverProps {
  listId: string
  item: ListItem
  color: string
}

function QuantityPopover({ listId, item, color }: QuantityPopoverProps) {
  const { setQuantity, setBoughtQuantity, removeItem } = useContext(ListsContext)
  const t = useStrings()

  return (
    <div className={styles.popover} role='dialog' aria-label={item.person}>
      <div className={styles.popoverHeader}>
        <PersonAvatar name={item.person} color={color} />
        <span className={styles.popoverName}>{item.person}</span>
      </div>
      <Stepper
        label={t.wantQuantity}
        value={item.qty}
        min={0}
        max={maxQuantity}
        onChange={(next) => (next == 0 ? removeItem(listId, item.id) : setQuantity(listId, item.id, next))}
      />
      <Stepper
        label={t.bought}
        value={item.boughtQty}
        min={0}
        max={item.qty}
        onChange={(next) => setBoughtQuantity(listId, item.id, next)}
      />
    </div>
  )
}

interface StepperProps {
  label: string
  value: number
  min: number
  max: number
  onChange: (next: number) => void
}

function Stepper({ label, value, min, max, onChange }: StepperProps) {
  const t = useStrings()

  return (
    <div className={styles.stepperRow}>
      <span className={styles.stepperLabel}>{label}</span>
      <div className={styles.stepper} role='group' aria-label={label}>
        <button
          type='button'
          className={styles.stepButton}
          aria-label={t.oneLess}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
        >
          −
        </button>
        <span className={styles.stepValue} aria-live='polite'>
          {value}
        </span>
        <button
          type='button'
          className={styles.stepButton}
          aria-label={t.oneMore}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
        >
          +
        </button>
      </div>
    </div>
  )
}

interface AddPersonChipProps {
  listId: string
  card: PokemonCard
  print?: string
  people: { person: string; color: string }[]
}

export function AddPersonChip({ listId, card, print, people }: AddPersonChipProps) {
  const { addCard } = useContext(ListsContext)
  const t = useStrings()
  const { isOpen, toggle, close, wrapperRef, triggerRef } = usePopover()

  return (
    <span className={styles.wrapper} ref={wrapperRef}>
      <button
        ref={triggerRef}
        type='button'
        className={`${styles.chip} ${styles.addChip}`}
        title={t.addPersonToCard}
        aria-label={t.addPersonToCard}
        aria-expanded={isOpen}
        onClick={toggle}
      >
        +
      </button>
      {isOpen && (
        <div className={styles.popover} role='dialog' aria-label={t.addPersonToCard}>
          {people.map(({ person, color }) => (
            <button
              key={person}
              type='button'
              className={styles.personOption}
              onClick={() => {
                addCard(listId, card, print, [person], 1)
                close()
              }}
            >
              <PersonAvatar name={person} color={color} />
              <span>{person}</span>
            </button>
          ))}
        </div>
      )}
    </span>
  )
}
