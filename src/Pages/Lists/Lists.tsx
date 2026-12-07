import { FormEvent, useContext, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ListTabs from '../../Components/ListTabs/ListTabs'
import { HeaderContext } from '../../Header/HeaderProvider'
import SearchToggle from '../../Header/SearchToggle/SearchToggle'
import { AuthContext } from '../../util/auth/AuthProvider'
import { useStrings } from '../../util/ui/language/LanguageProvider'
import { ListsContext } from '../../util/ui/lists/ListsProvider'
import { listNameMaxLength } from '../../util/ui/lists/ShoppingList'
import { useDocumentTitle } from '../../util/ui/useDocumentTitle'
import { useIsMobile } from '../../util/ui/useIsMobile'
import PokemonSuggestions from '../Pokemon/PokemonSuggestions'
import pageStyles from '../Page.module.scss'
import styles from './Lists.module.scss'

export default function Lists() {
  const { setHeaderItem, setBusy } = useContext(HeaderContext)
  const { status, signIn } = useContext(AuthContext)
  const { lists, isLoading, error, createList } = useContext(ListsContext)
  const isMobile = useIsMobile()
  const navigate = useNavigate()
  const t = useStrings()
  const [name, setName] = useState('')
  const trimmedName = name.trim()

  useDocumentTitle(t.lists)

  useEffect(() => {
    setHeaderItem(undefined)
  }, [setHeaderItem])

  useEffect(() => {
    setBusy(isLoading)
  }, [setBusy, isLoading])

  useEffect(() => () => setBusy(false), [setBusy])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (trimmedName.length == 0) {
      return
    }
    const listId = await createList(trimmedName, [t.listMe])
    if (listId != undefined) {
      setName('')
      navigate(`/lists/${listId}`)
    }
  }

  return (
    <div className={styles.listsPage}>
      <div className={`${pageStyles.backdrop} ${pageStyles.backdropFavorites}`} aria-hidden='true' />
      <PokemonSuggestions />
      <ListTabs />
      {status == 'signedOut' ? (
        <div className={styles.message}>
          <div className={styles.headline}>{t.noLists}</div>
          <div className={styles.detail}>{t.signInForLists}</div>
          <button type='button' className={styles.signIn} onClick={() => void signIn()}>
            {t.signInWithGoogle}
          </button>
        </div>
      ) : (
        <>
          <div className={styles.headerStatus}>
            <span className={pageStyles.pageCount}>{`${lists.length} ${t.listNoun(lists.length)}`}</span>
          </div>
          {error && (
            <div className={styles.error} role='alert'>
              {t.listsErrors[error]}
            </div>
          )}
          <form className={styles.createRow} onSubmit={(event) => void submit(event)}>
            <input
              className={styles.input}
              type='text'
              placeholder={t.newListPlaceholder}
              aria-label={t.listName}
              maxLength={listNameMaxLength}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <button type='submit' className={styles.primaryButton} disabled={trimmedName.length == 0 || status != 'signedIn'}>
              {t.createList}
            </button>
          </form>
          {!isLoading && lists.length == 0 ? (
            <div className={styles.message}>
              <div className={styles.headline}>{t.noLists}</div>
              <div className={styles.detail}>{t.noListsHint}</div>
            </div>
          ) : (
            <ul className={styles.overview}>
              {lists.map((list) => (
                <li key={list.id}>
                  <Link className={styles.listLink} to={`/lists/${list.id}`}>
                    <span className={styles.listName}>{list.name}</span>
                    <span className={styles.listMeta}>
                      {[t.cardCount(list.items.reduce((sum, item) => sum + item.qty, 0)), list.people.join(', ')]
                        .filter((part) => part != '')
                        .join(' · ')}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {isMobile && <SearchToggle floating />}
    </div>
  )
}
