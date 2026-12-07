import { useContext, useEffect, useMemo, useState } from 'react'
import CardsValue from '../../Components/CardsValue/CardsValue'
import ListTabs from '../../Components/ListTabs/ListTabs'
import ShareFavoritesDialog from '../../Components/ShareFavoritesDialog/ShareFavoritesDialog'
import { HeaderContext } from '../../Header/HeaderProvider'
import SearchToggle from '../../Header/SearchToggle/SearchToggle'
import { AuthContext } from '../../util/auth/AuthProvider'
import { CardEntry } from '../../util/api/pokemonTGC/model/PokemonCard'
import { useCardsOfSets } from '../../util/api/pokemonTGC/hooks'
import { noBaseParams, useCardNavigation } from '../../util/ui/cards/useCardNavigation'
import { useVisibleEntries } from '../../util/ui/cards/useVisibleCards'
import { FavoritesContext, FavoritesSource } from '../../util/ui/favorites/FavoritesProvider'
import { ShareContext } from '../../util/ui/favorites/ShareProvider'
import { useStrings } from '../../util/ui/language/LanguageProvider'
import { useDocumentTitle, useOpenCardName } from '../../util/ui/useDocumentTitle'
import { useIsMobile } from '../../util/ui/useIsMobile'
import CardList from '../Market/CardList/CardList'
import cardListStyles from '../Market/CardList/CardList.module.scss'
import cardStyles from '../Market/CardList/Components/Card/Card.module.scss'
import PokemonSuggestions from '../Pokemon/PokemonSuggestions'
import pageStyles from '../Page.module.scss'
import styles from './Inventory.module.scss'

export default function Inventory() {
  const { setHeaderItem, setBusy } = useContext(HeaderContext)
  const { favorites, source, isLoading, error } = useContext(FavoritesContext)
  const { status, signIn } = useContext(AuthContext)
  const { error: shareError } = useContext(ShareContext)
  const isMobile = useIsMobile()
  const t = useStrings()

  const { openCardId, openCard, stepToCard, closeCard } = useCardNavigation(noBaseParams)

  const setIds = useMemo(() => [...new Set(favorites.map((favorite) => favorite.setId))], [favorites])
  const setQueries = useCardsOfSets(setIds)
  const isFetching = setQueries.some((setQuery) => setQuery.isFetching)

  const allFavoriteEntries = useMemo(() => {
    const cardsById = new Map(setQueries.flatMap((setQuery) => setQuery.data ?? []).map((card) => [card.id, card]))
    return favorites.flatMap((favorite): CardEntry[] => {
      const card = cardsById.get(favorite.cardId)
      return card == undefined ? [] : [favorite.print == undefined ? { card } : { card, print: favorite.print }]
    })
  }, [setQueries, favorites])
  const favoriteEntries = useVisibleEntries(allFavoriteEntries) ?? []
  useDocumentTitle(useOpenCardName(allFavoriteEntries, openCardId), t.favorites)

  useEffect(() => {
    setHeaderItem(undefined)
  }, [setHeaderItem])

  useEffect(() => {
    setBusy(isFetching)
  }, [setBusy, isFetching])

  useEffect(() => () => setBusy(false), [setBusy])

  return (
    <div className={styles.inventoryPage}>
      <div className={`${pageStyles.backdrop} ${pageStyles.backdropFavorites}`} aria-hidden='true' />
      <PokemonSuggestions hasLocalResults={favoriteEntries.length > 0} />
      <ListTabs />
      <FavoritesStatus count={favorites.length} source={source} isLoading={isLoading} />
      {!isLoading && !isFetching && allFavoriteEntries.length > 0 && (
        <CardsValue entries={allFavoriteEntries} label={t.favoritesValue} showPricedTotal={false} className={styles.summaryValue} />
      )}
      {error && (
        <div className={styles.error} role='alert'>
          {t.favoritesErrors[error]}
        </div>
      )}
      {shareError && (
        <div className={styles.error} role='alert'>
          {t.shareErrors[shareError]}
        </div>
      )}
      {isLoading ? null : favorites.length == 0 ? (
        <div className={styles.inventory}>
          <div className={styles.headline}>{t.noFavorites}</div>
          <div className={styles.detail}>{t.noFavoritesHint}</div>
          {status == 'signedOut' && (
            <>
              <div className={styles.detail}>{t.signInHint}</div>
              <button type='button' className={styles.signIn} onClick={() => void signIn()}>
                {t.signInWithGoogle}
              </button>
            </>
          )}
        </div>
      ) : (
        <div className={styles.favorites}>
          {isFetching ? (
            <FavoritesSkeleton count={favorites.length} />
          ) : (
            <CardList
              entries={favoriteEntries}
              openCardId={openCardId}
              onOpenCard={openCard}
              onStepToCard={stepToCard}
              onCloseCard={closeCard}
              showUrgency
            />
          )}
        </div>
      )}
      {isMobile && <SearchToggle floating />}
    </div>
  )
}

interface FavoritesStatusProps {
  count: number
  source: FavoritesSource
  isLoading: boolean
}

function FavoritesStatus(props: FavoritesStatusProps) {
  const t = useStrings()
  const countLabel = props.isLoading ? t.loadingFavorites : `${props.count} ${t.favoriteNoun(props.count)}`

  return (
    <div className={styles.headerStatus}>
      <span className={styles.pageCount}>{countLabel}</span>
      <span className={styles.syncTag}>{props.source == 'cloud' ? t.synced : t.onThisDevice}</span>
      {!props.isLoading && <ShareChip count={props.count} />}
    </div>
  )
}

function ShareChip({ count }: { count: number }) {
  const { status, signIn } = useContext(AuthContext)
  const { share, isLoading } = useContext(ShareContext)
  const [isDialogOpen, setDialogOpen] = useState(false)
  const t = useStrings()

  if (status == 'signedOut') {
    return count == 0 ? null : (
      <button type='button' className={styles.shareChip} onClick={() => void signIn()}>
        {t.signInToShare}
      </button>
    )
  }
  if (status == 'loading' || isLoading || (share == undefined && count == 0)) {
    return null
  }

  return (
    <>
      <button
        type='button'
        className={share == undefined ? styles.shareChip : `${styles.shareChip} ${styles.shared}`}
        onClick={() => setDialogOpen(true)}
      >
        {share == undefined ? t.share : t.shared}
      </button>
      {isDialogOpen && <ShareFavoritesDialog onDismiss={() => setDialogOpen(false)} />}
    </>
  )
}

function FavoritesSkeleton({ count }: { count: number }) {
  const t = useStrings()

  return (
    <div className={cardListStyles.cardList} aria-busy='true' aria-label={t.loadingFavorites}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={`${cardStyles.cardWrapper} ${styles.skeletonTile}`}>
          <div className={styles.skeletonImage} />
          <div className={styles.skeletonName} />
          <div className={styles.skeletonPrice} />
        </div>
      ))}
    </div>
  )
}
