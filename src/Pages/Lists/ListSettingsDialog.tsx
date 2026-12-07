import { FormEvent, KeyboardEvent, useContext, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import styles from '../../Components/ShareFavoritesDialog/ShareFavoritesDialog.module.scss'
import { useStrings } from '../../util/ui/language/LanguageProvider'
import { ListsContext } from '../../util/ui/lists/ListsProvider'
import { listNameMaxLength, maxPeople, personNameMaxLength, ShoppingList } from '../../util/ui/lists/ShoppingList'
import { useModalBehaviour } from '../../util/ui/useModalBehaviour'
import listStyles from './Lists.module.scss'

interface ListSettingsDialogProps {
  list: ShoppingList
  onDismiss: () => void
  onDeleted: () => void
}

export default function ListSettingsDialog({ list, onDismiss, onDeleted }: ListSettingsDialogProps) {
  const containerRef = useRef<HTMLFormElement>(null)
  useModalBehaviour(containerRef, onDismiss)
  const t = useStrings()
  const { renameList, deleteList, addPerson, renamePerson, removePerson } = useContext(ListsContext)
  const [name, setName] = useState(list.name)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [newPerson, setNewPerson] = useState('')
  const [confirmingPerson, setConfirmingPerson] = useState<string | undefined>(undefined)
  const [isConfirmingDelete, setConfirmingDelete] = useState(false)
  const nameInputId = useId()

  const trimmedName = name.trim()
  const canSaveName = trimmedName.length > 0 && trimmedName != list.name
  const trimmedNewPerson = newPerson.trim()
  const canAddPerson = trimmedNewPerson.length > 0 && !list.people.includes(trimmedNewPerson) && list.people.length < maxPeople

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (canSaveName) {
      renameList(list.id, trimmedName)
    }
  }

  const commitPerson = (person: string) => {
    const draft = drafts[person]?.trim()
    setDrafts((previous) => {
      const next = { ...previous }
      delete next[person]
      return next
    })
    if (draft != undefined && draft.length > 0 && draft != person && !list.people.includes(draft)) {
      renamePerson(list.id, person, draft)
    }
  }

  const onPersonKeyDown = (event: KeyboardEvent<HTMLInputElement>, person: string) => {
    if (event.key == 'Enter') {
      event.preventDefault()
      commitPerson(person)
    }
  }

  const submitNewPerson = () => {
    if (canAddPerson) {
      addPerson(list.id, trimmedNewPerson)
      setNewPerson('')
    }
  }

  const requestRemovePerson = (person: string) => {
    if (list.items.some((item) => item.person == person)) {
      setConfirmingPerson(person)
      return
    }
    removePerson(list.id, person)
  }

  const confirmingCount = list.items.filter((item) => item.person == confirmingPerson).reduce((sum, item) => sum + item.qty, 0)

  return createPortal(
    <div className={styles.wrapper} onClick={(event) => event.stopPropagation()}>
      <div className={styles.overlay} onClick={onDismiss} />
      <form
        className={styles.dialog}
        ref={containerRef}
        role='dialog'
        aria-modal='true'
        aria-labelledby='list-settings-title'
        onSubmit={submit}
      >
        <h2 className={styles.headline} id='list-settings-title'>
          {t.editList}
        </h2>
        <div className={styles.field}>
          <label className={styles.label} htmlFor={nameInputId}>
            {t.listName}
          </label>
          <div className={styles.linkRow}>
            <input
              id={nameInputId}
              className={styles.input}
              type='text'
              maxLength={listNameMaxLength}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <button type='submit' className={styles.primaryButton} disabled={!canSaveName}>
              {t.save}
            </button>
          </div>
        </div>
        <div className={styles.field}>
          <span className={styles.label}>{t.listPeople}</span>
          {list.people.map((person) => (
            <div key={person} className={styles.linkRow}>
              <input
                className={styles.input}
                type='text'
                aria-label={t.listPeople}
                maxLength={personNameMaxLength}
                value={drafts[person] ?? person}
                onChange={(event) => setDrafts((previous) => ({ ...previous, [person]: event.target.value }))}
                onBlur={() => commitPerson(person)}
                onKeyDown={(event) => onPersonKeyDown(event, person)}
              />
              {list.people.length > 1 && (
                <button
                  type='button'
                  className={listStyles.removeButton}
                  aria-label={t.removePerson(person)}
                  onClick={() => requestRemovePerson(person)}
                >
                  ×
                </button>
              )}
            </div>
          ))}
          {confirmingPerson != undefined && (
            <>
              <p className={styles.detail}>{t.removePersonBody(confirmingPerson, t.cardCount(confirmingCount))}</p>
              <div className={styles.actions}>
                <button type='button' className={styles.secondaryButton} onClick={() => setConfirmingPerson(undefined)}>
                  {t.cancel}
                </button>
                <button
                  type='button'
                  className={styles.removeButton}
                  onClick={() => {
                    removePerson(list.id, confirmingPerson)
                    setConfirmingPerson(undefined)
                  }}
                >
                  {t.removePerson(confirmingPerson)}
                </button>
              </div>
            </>
          )}
          {list.people.length < maxPeople && (
            <div className={styles.linkRow}>
              <input
                className={styles.input}
                type='text'
                placeholder={t.personNamePlaceholder}
                aria-label={t.personNamePlaceholder}
                maxLength={personNameMaxLength}
                value={newPerson}
                onChange={(event) => setNewPerson(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key == 'Enter') {
                    event.preventDefault()
                    submitNewPerson()
                  }
                }}
              />
              <button type='button' className={styles.secondaryButton} disabled={!canAddPerson} onClick={submitNewPerson}>
                {t.addPerson}
              </button>
            </div>
          )}
        </div>
        {isConfirmingDelete ? (
          <>
            <p className={styles.detail}>{t.deleteListBody(list.name)}</p>
            <div className={styles.actions}>
              <button type='button' className={styles.secondaryButton} onClick={() => setConfirmingDelete(false)}>
                {t.cancel}
              </button>
              <button
                type='button'
                className={styles.removeButton}
                onClick={() => {
                  deleteList(list.id)
                  onDeleted()
                }}
              >
                {t.deleteList}
              </button>
            </div>
          </>
        ) : (
          <div className={styles.actions}>
            <button type='button' className={`${styles.removeButton} ${styles.leading}`} onClick={() => setConfirmingDelete(true)}>
              {t.deleteList}
            </button>
            <button type='button' className={styles.secondaryButton} onClick={onDismiss}>
              {t.close}
            </button>
          </div>
        )}
      </form>
    </div>,
    document.body
  )
}
