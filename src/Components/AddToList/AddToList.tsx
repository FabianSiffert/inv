import { useContext, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PokemonCard } from '../../util/api/pokemonTGC/model/PokemonCard'
import { AuthContext } from '../../util/auth/AuthProvider'
import { useStrings } from '../../util/ui/language/LanguageProvider'
import { ListsContext } from '../../util/ui/lists/ListsProvider'
import { isSameCard, listNameMaxLength, maxQuantity } from '../../util/ui/lists/ShoppingList'
import { SearchContext } from '../../util/ui/search/SearchProvider'
import styles from './AddToList.module.scss'

interface AddToListProps {
  card: PokemonCard
  print?: string
}

interface LastChoice {
  listId: string
  people: string[]
}

interface StoredChoice {
  listId?: unknown
  people?: unknown
  person?: unknown
}

const lastChoiceStorageKey = 'inv-last-list-choice'

const readLastChoice = (): LastChoice | undefined => {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(lastChoiceStorageKey) ?? 'null') as StoredChoice | null
    if (typeof parsed?.listId != 'string') {
      return undefined
    }
    const people = Array.isArray(parsed.people)
      ? parsed.people.filter((person): person is string => typeof person == 'string')
      : typeof parsed.person == 'string'
        ? [parsed.person]
        : []
    return { listId: parsed.listId, people }
  } catch {
    return undefined
  }
}

const writeLastChoice = (choice: LastChoice) => {
  try {
    window.localStorage.setItem(lastChoiceStorageKey, JSON.stringify(choice))
  } catch {
    return
  }
}

export function AddToList({ card, print }: AddToListProps) {
  const { status } = useContext(AuthContext)
  const { lists, isLoading } = useContext(ListsContext)
  const { closeSearch } = useContext(SearchContext)
  const [isOpen, setOpen] = useState(false)
  const t = useStrings()

  const memberships = useMemo(
    () =>
      lists.flatMap((list) => {
        const items = list.items.filter((item) => isSameCard(item, card.id, print))
        return items.length == 0 ? [] : [{ list, items }]
      }),
    [lists, card.id, print]
  )

  if (status != 'signedIn' || isLoading) {
    return null
  }

  if (!isOpen && memberships.length == 0) {
    return (
      <button type='button' className={`${styles.addButton} ${styles.standalone}`} onClick={() => setOpen(true)}>
        + {t.addToList}
      </button>
    )
  }

  return (
    <section className={styles.panel}>
      {memberships.length > 0 && (
        <div className={styles.memberships} aria-label={t.lists}>
          {memberships.map(({ list, items }) => (
            <Link key={list.id} className={styles.membership} to={`/lists/${list.id}`} onClick={closeSearch}>
              <span className={styles.membershipName}>{list.name}</span>
              <span className={styles.membershipCount}>
                {items.map((item) => (list.people.length > 1 ? `${item.qty}× ${item.person}` : `${item.qty}×`)).join(', ')}
              </span>
            </Link>
          ))}
          {!isOpen && (
            <button type='button' className={styles.addButton} onClick={() => setOpen(true)}>
              + {t.addToList}
            </button>
          )}
        </div>
      )}
      {isOpen && <AddForm card={card} print={print} onClose={() => setOpen(false)} />}
    </section>
  )
}

interface AddFormProps extends AddToListProps {
  onClose: () => void
}

function AddForm({ card, print, onClose }: AddFormProps) {
  const { lists, createList, addCard } = useContext(ListsContext)
  const t = useStrings()
  const newestFirst = useMemo(() => [...lists].reverse(), [lists])
  const [lastChoice] = useState(readLastChoice)
  const [listId, setListId] = useState<string | undefined>(() =>
    lastChoice != undefined && lists.some((list) => list.id == lastChoice.listId) ? lastChoice.listId : newestFirst[0]?.id
  )
  const [selectedPeople, setSelectedPeople] = useState<string[]>(lastChoice?.people ?? [])
  const [qty, setQty] = useState(1)
  const [isCreating, setCreating] = useState(lists.length == 0)
  const [newName, setNewName] = useState('')

  const entryKey = print == undefined ? card.id : `${card.id}#${print}`
  const [qtyKey, setQtyKey] = useState(entryKey)
  if (qtyKey != entryKey) {
    setQtyKey(entryKey)
    setQty(1)
  }

  const list = lists.find((entry) => entry.id == listId)
  const chosenPeople = useMemo(() => {
    if (list == undefined) {
      return []
    }
    const selected = list.people.filter((person) => selectedPeople.includes(person))
    return selected.length > 0 ? selected : list.people.slice(0, 1)
  }, [list, selectedPeople])
  const trimmedName = newName.trim()

  const create = async () => {
    if (trimmedName.length == 0) {
      return
    }
    const createdId = await createList(trimmedName, [t.listMe])
    if (createdId != undefined) {
      setListId(createdId)
      setCreating(false)
      setNewName('')
    }
  }

  const togglePerson = (person: string) => {
    if (!chosenPeople.includes(person)) {
      setSelectedPeople([...chosenPeople, person])
    } else if (chosenPeople.length > 1) {
      setSelectedPeople(chosenPeople.filter((entry) => entry != person))
    }
  }

  const submit = () => {
    if (list == undefined || chosenPeople.length == 0) {
      return
    }
    addCard(list.id, card, print, chosenPeople, qty)
    writeLastChoice({ listId: list.id, people: chosenPeople })
    onClose()
  }

  return (
    <div className={styles.form}>
      <div className={styles.group}>
        <span className={styles.label}>{t.listLabel}</span>
        <div className={styles.options} role='radiogroup' aria-label={t.listLabel}>
          {newestFirst.map((entry) => (
            <button
              key={entry.id}
              type='button'
              role='radio'
              aria-checked={entry.id == listId}
              className={entry.id == listId ? `${styles.option} ${styles.current}` : styles.option}
              onClick={() => {
                setListId(entry.id)
                setCreating(false)
              }}
            >
              {entry.name}
            </button>
          ))}
          {!isCreating && (
            <button type='button' className={`${styles.option} ${styles.quiet}`} onClick={() => setCreating(true)}>
              + {t.newList}
            </button>
          )}
        </div>
        {isCreating && (
          <div className={styles.createRow}>
            <input
              className={styles.input}
              type='text'
              placeholder={t.newListPlaceholder}
              aria-label={t.newList}
              maxLength={listNameMaxLength}
              value={newName}
              autoFocus
              onChange={(event) => setNewName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key == 'Enter') {
                  event.preventDefault()
                  void create()
                }
              }}
            />
            <button type='button' className={styles.secondaryButton} disabled={trimmedName.length == 0} onClick={() => void create()}>
              {t.createList}
            </button>
          </div>
        )}
      </div>
      {list != undefined && list.people.length > 1 && (
        <div className={styles.group}>
          <span className={styles.label}>{t.listFor}</span>
          <div className={styles.options} role='group' aria-label={t.listFor}>
            {list.people.map((entry) => (
              <button
                key={entry}
                type='button'
                role='checkbox'
                aria-checked={chosenPeople.includes(entry)}
                className={chosenPeople.includes(entry) ? `${styles.option} ${styles.current}` : styles.option}
                onClick={() => togglePerson(entry)}
              >
                {entry}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className={styles.actions}>
        <div className={styles.stepper}>
          <button type='button' className={styles.stepButton} aria-label={t.oneLess} disabled={qty <= 1} onClick={() => setQty(qty - 1)}>
            −
          </button>
          <span className={styles.quantity} aria-live='polite'>
            {qty}
          </span>
          <button
            type='button'
            className={styles.stepButton}
            aria-label={t.oneMore}
            disabled={qty >= maxQuantity}
            onClick={() => setQty(qty + 1)}
          >
            +
          </button>
        </div>
        <button type='button' className={styles.textButton} onClick={onClose}>
          {t.cancel}
        </button>
        <button type='button' className={styles.primaryButton} disabled={list == undefined || chosenPeople.length == 0} onClick={submit}>
          {t.addCardToList}
        </button>
      </div>
    </div>
  )
}
