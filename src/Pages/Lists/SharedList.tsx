import { useContext, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CopyButton } from '../../Components/CopyButton/CopyButton'
import { HeaderContext } from '../../Header/HeaderProvider'
import SearchToggle from '../../Header/SearchToggle/SearchToggle'
import { AuthContext } from '../../util/auth/AuthProvider'
import { useStrings } from '../../util/ui/language/LanguageProvider'
import { SharedShoppingList } from '../../util/ui/lists/ShoppingList'
import { useDocumentTitle } from '../../util/ui/useDocumentTitle'
import { useIsMobile } from '../../util/ui/useIsMobile'
import PokemonSuggestions from '../Pokemon/PokemonSuggestions'
import pageStyles from '../Page.module.scss'
import { ListView, useListContent } from './ListView'
import styles from './Lists.module.scss'

type SharedListState =
  { status: 'loading' } | { status: 'missing' } | { status: 'failed' } | { status: 'ready'; shared: SharedShoppingList }

export default function SharedList() {
  const { token = '' } = useParams()
  const { setHeaderItem, setBusy } = useContext(HeaderContext)
  const { user } = useContext(AuthContext)
  const isMobile = useIsMobile()
  const t = useStrings()

  const [state, setState] = useState<SharedListState>({ status: 'loading' })
  const [stateToken, setStateToken] = useState(token)
  if (stateToken != token) {
    setStateToken(token)
    setState({ status: 'loading' })
  }

  useEffect(() => {
    let cancelled = false
    let unsubscribe: (() => void) | undefined
    import('../../util/ui/lists/cloudLists')
      .then((module) => {
        if (cancelled) {
          return
        }
        unsubscribe = module.subscribeToSharedList(
          token,
          (shared) => setState(shared == undefined ? { status: 'missing' } : { status: 'ready', shared }),
          () => setState({ status: 'failed' })
        )
      })
      .catch(() => setState({ status: 'failed' }))
    return () => {
      cancelled = true
      unsubscribe?.()
    }
  }, [token])

  const shared = state.status == 'ready' ? state.shared : undefined
  const list = shared?.list
  const content = useListContent(list)
  const { visibleGroups, exportText, isFetching } = content

  useDocumentTitle(list?.name, t.sharedList)

  useEffect(() => {
    setHeaderItem(undefined)
  }, [setHeaderItem])

  useEffect(() => {
    setBusy(state.status == 'loading' || isFetching)
  }, [setBusy, state.status, isFetching])

  useEffect(() => () => setBusy(false), [setBusy])

  return (
    <div className={styles.listsPage}>
      <div className={`${pageStyles.backdrop} ${pageStyles.backdropFavorites}`} aria-hidden='true' />
      <PokemonSuggestions hasLocalResults={visibleGroups.length > 0} />
      {state.status == 'missing' || state.status == 'failed' ? (
        <div className={styles.message}>
          <div className={styles.headline}>{state.status == 'missing' ? t.sharedListMissing : t.sharedListFailed}</div>
          {state.status == 'missing' && <div className={styles.detail}>{t.sharedListMissingHint}</div>}
          <Link className={pageStyles.backLink} to='/'>
            {t.returnToBase}
          </Link>
        </div>
      ) : (
        shared != undefined &&
        list != undefined && (
          <>
            <div className={styles.titleRow}>
              <h1 className={pageStyles.pageHeadline}>{list.name}</h1>
              <span className={styles.viewOnlyTag}>{t.viewOnly}</span>
              {exportText != '' && <CopyButton value={exportText} label={t.copyListAsText} />}
            </div>
            {user?.uid == shared.owner && (
              <div className={styles.ownerHint}>
                {t.ownSharedListHint}{' '}
                <Link className={styles.inlineLink} to={`/lists/${list.id}`}>
                  {t.openYourList}
                </Link>
              </div>
            )}
            <ListView list={list} content={content} readOnly />
          </>
        )
      )}
      {isMobile && <SearchToggle floating />}
    </div>
  )
}
