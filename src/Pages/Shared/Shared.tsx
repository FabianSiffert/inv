import { useContext, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import CardsValue from '../../Components/CardsValue/CardsValue'
import InfoHint from '../../Components/InfoHint/InfoHint'
import { HeaderContext } from '../../Header/HeaderProvider'
import SearchToggle from '../../Header/SearchToggle/SearchToggle'
import { CardEntry } from '../../util/api/pokemonTGC/model/PokemonCard'
import { useCardsOfSets } from '../../util/api/pokemonTGC/hooks'
import { AuthContext } from '../../util/auth/AuthProvider'
import { noBaseParams, useCardNavigation } from '../../util/ui/cards/useCardNavigation'
import { useVisibleEntries } from '../../util/ui/cards/useVisibleCards'
import type { SharedFavorites } from '../../util/ui/favorites/cloudShares'
import { Favorite, favoriteKey, Urgency } from '../../util/ui/favorites/Favorite'
import { SharedList, SharedListContext } from '../../util/ui/favorites/SharedListContext'
import { useStrings } from '../../util/ui/language/LanguageProvider'
import { useDocumentTitle, useOpenCardName } from '../../util/ui/useDocumentTitle'
import { useIsMobile } from '../../util/ui/useIsMobile'
import CardList from '../Market/CardList/CardList'
import pageStyles from '../Page.module.scss'
import styles from './Shared.module.scss'

type ShareState = { status: 'loading' } | { status: 'missing' } | { status: 'failed' } | { status: 'ready'; share: SharedFavorites }

const noFavorites: Favorite[] = []

export default function Shared() {
  const { token = '' } = useParams()
  const { setHeaderItem, setBusy } = useContext(HeaderContext)
  const { user } = useContext(AuthContext)
  const isMobile = useIsMobile()
  const t = useStrings()

  const [state, setState] = useState<ShareState>({ status: 'loading' })
  const [stateToken, setStateToken] = useState(token)
  if (stateToken != token) {
    setStateToken(token)
    setState({ status: 'loading' })
  }

  useEffect(() => {
    let cancelled = false
    let unsubscribe: (() => void) | undefined
    import('../../util/ui/favorites/cloudShares')
      .then((module) => {
        if (cancelled) {
          return
        }
        unsubscribe = module.subscribeToShare(
          token,
          (share) => setState(share == undefined ? { status: 'missing' } : { status: 'ready', share }),
          () => setState({ status: 'failed' })
        )
      })
      .catch(() => setState({ status: 'failed' }))
    return () => {
      cancelled = true
      unsubscribe?.()
    }
  }, [token])

  const share = state.status == 'ready' ? state.share : undefined
  const favorites = share?.favorites ?? noFavorites
  const ownerName = share?.name

  const { openCardId, openCard, stepToCard, closeCard } = useCardNavigation(noBaseParams)

  const setIds = useMemo(() => [...new Set(favorites.map((favorite) => favorite.setId))], [favorites])
  const setQueries = useCardsOfSets(setIds)
  const isFetching = setQueries.some((setQuery) => setQuery.isFetching)

  const allEntries = useMemo(() => {
    const cardsById = new Map(setQueries.flatMap((setQuery) => setQuery.data ?? []).map((card) => [card.id, card]))
    return favorites.flatMap((favorite): CardEntry[] => {
      const card = cardsById.get(favorite.cardId)
      return card == undefined ? [] : [favorite.print == undefined ? { card } : { card, print: favorite.print }]
    })
  }, [setQueries, favorites])
  const sharedList = useMemo<SharedList | undefined>(() => {
    if (ownerName == undefined) {
      return undefined
    }
    const urgencies = new Map(favorites.map((favorite) => [favoriteKey(favorite), favorite.urgency]))
    return {
      ownerName,
      urgencyOf: (cardId: string, print?: string): Urgency => urgencies.get(favoriteKey({ cardId, print })) ?? 'normal'
    }
  }, [ownerName, favorites])

  const entries = useVisibleEntries(allEntries, sharedList?.urgencyOf) ?? []
  useDocumentTitle(useOpenCardName(allEntries, openCardId), ownerName == undefined ? undefined : t.sharedFavoritesOf(ownerName))

  useEffect(() => {
    setHeaderItem(undefined)
  }, [setHeaderItem])

  useEffect(() => {
    setBusy(state.status == 'loading' || isFetching)
  }, [setBusy, state.status, isFetching])

  useEffect(() => () => setBusy(false), [setBusy])

  return (
    <div className={styles.sharedPage}>
      <div className={`${pageStyles.backdrop} ${pageStyles.backdropFavorites}`} aria-hidden='true' />
      {state.status == 'missing' || state.status == 'failed' ? (
        <div className={styles.message}>
          <div className={styles.headline}>{state.status == 'missing' ? t.sharedListMissing : t.sharedListFailed}</div>
          {state.status == 'missing' && <div className={styles.detail}>{t.sharedListMissingHint}</div>}
          <Link className={styles.homeLink} to='/'>
            {t.returnToBase}
          </Link>
        </div>
      ) : (
        sharedList != undefined &&
        share != undefined && (
          <SharedListContext.Provider value={sharedList}>
            <div className={styles.banner}>
              <h1 className={styles.ownerTitle}>{t.sharedFavoritesOf(sharedList.ownerName)}</h1>
              <div className={styles.bannerStatus}>
                <span className={styles.pageCount}>{`${favorites.length} ${t.favoriteNoun(favorites.length)}`}</span>
                <span className={styles.viewOnlyTag}>{t.viewOnly}</span>
                <InfoHint label={t.sharedListInfo}>{t.sharedListHint(sharedList.ownerName)}</InfoHint>
              </div>
              {user?.uid == share.owner && (
                <div className={styles.detail}>
                  {t.ownSharedListHint}{' '}
                  <Link className={styles.inlineLink} to='/inventory'>
                    {t.openYourFavorites}
                  </Link>
                </div>
              )}
            </div>
            {!isFetching && allEntries.length > 0 && (
              <CardsValue entries={allEntries} label={t.favoritesValue} showPricedTotal={false} className={styles.summaryValue} />
            )}
            {favorites.length == 0 ? (
              <div className={styles.message}>
                <div className={styles.headline}>{t.sharedListEmpty}</div>
              </div>
            ) : (
              !isFetching && (
                <div className={styles.favorites}>
                  <CardList
                    entries={entries}
                    openCardId={openCardId}
                    onOpenCard={openCard}
                    onStepToCard={stepToCard}
                    onCloseCard={closeCard}
                    showUrgency
                  />
                </div>
              )
            )}
          </SharedListContext.Provider>
        )
      )}
      {isMobile && <SearchToggle floating />}
    </div>
  )
}
