import { useContext, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CopyButton } from '../../Components/CopyButton/CopyButton'
import ListTabs from '../../Components/ListTabs/ListTabs'
import { HeaderContext } from '../../Header/HeaderProvider'
import SearchToggle from '../../Header/SearchToggle/SearchToggle'
import { AuthContext } from '../../util/auth/AuthProvider'
import { useStrings } from '../../util/ui/language/LanguageProvider'
import { ListsContext } from '../../util/ui/lists/ListsProvider'
import { useDocumentTitle } from '../../util/ui/useDocumentTitle'
import { useIsMobile } from '../../util/ui/useIsMobile'
import PokemonSuggestions from '../Pokemon/PokemonSuggestions'
import pageStyles from '../Page.module.scss'
import ListSettingsDialog from './ListSettingsDialog'
import ListShareDialog from './ListShareDialog'
import { ListView, useListContent } from './ListView'
import styles from './Lists.module.scss'

export default function ListDetail() {
  const { id = '' } = useParams()
  const { setHeaderItem, setBusy } = useContext(HeaderContext)
  const { status, signIn } = useContext(AuthContext)
  const { lists, isLoading, error } = useContext(ListsContext)
  const isMobile = useIsMobile()
  const navigate = useNavigate()
  const t = useStrings()
  const [isEditing, setEditing] = useState(false)
  const [isSharing, setSharing] = useState(false)

  const list = lists.find((entry) => entry.id == id)
  const content = useListContent(list)
  const { visibleGroups, exportText, isFetching } = content

  useDocumentTitle(list?.name, t.lists)

  useEffect(() => {
    setHeaderItem(undefined)
  }, [setHeaderItem])

  useEffect(() => {
    setBusy(isLoading || isFetching)
  }, [setBusy, isLoading, isFetching])

  useEffect(() => () => setBusy(false), [setBusy])

  return (
    <div className={styles.listsPage}>
      <div className={`${pageStyles.backdrop} ${pageStyles.backdropFavorites}`} aria-hidden='true' />
      <PokemonSuggestions hasLocalResults={visibleGroups.length > 0} />
      <ListTabs />
      {status == 'signedOut' ? (
        <div className={styles.message}>
          <div className={styles.headline}>{t.lists}</div>
          <div className={styles.detail}>{t.signInForLists}</div>
          <button type='button' className={styles.signIn} onClick={() => void signIn()}>
            {t.signInWithGoogle}
          </button>
        </div>
      ) : isLoading ? null : list == undefined ? (
        <div className={styles.message}>
          <div className={styles.headline}>{t.listMissing}</div>
          <Link className={pageStyles.backLink} to='/lists'>
            {t.allLists}
          </Link>
        </div>
      ) : (
        <>
          <div className={pageStyles.backLinkRow}>
            <Link className={pageStyles.backLink} to='/lists'>
              {t.allLists}
            </Link>
          </div>
          <div className={styles.titleRow}>
            <h1 className={pageStyles.pageHeadline}>{list.name}</h1>
            <button type='button' className={styles.chip} onClick={() => setEditing(true)}>
              {t.editList}
            </button>
            <button
              type='button'
              className={list.shareToken == undefined ? styles.chip : `${styles.chip} ${styles.chipActive}`}
              onClick={() => setSharing(true)}
            >
              {list.shareToken == undefined ? t.share : t.shared}
            </button>
            {exportText != '' && <CopyButton value={exportText} label={t.copyListAsText} />}
          </div>
          {error && (
            <div className={styles.error} role='alert'>
              {t.listsErrors[error]}
            </div>
          )}
          <ListView list={list} content={content} />
          {isEditing && <ListSettingsDialog list={list} onDismiss={() => setEditing(false)} onDeleted={() => navigate('/lists')} />}
          {isSharing && <ListShareDialog list={list} onDismiss={() => setSharing(false)} />}
        </>
      )}
      {isMobile && <SearchToggle floating />}
    </div>
  )
}
