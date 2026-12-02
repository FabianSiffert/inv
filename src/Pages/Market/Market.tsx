import { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import CardsValue from '../../Components/CardsValue/CardsValue'
import SearchToggle from '../../Header/SearchToggle/SearchToggle'
import { HeaderContext } from '../../Header/HeaderProvider'
import { toCardEntries } from '../../util/api/pokemonTGC/model/PokemonCard'
import { PokemonSet, PokemonTCGSeries } from '../../util/api/pokemonTGC/model/PokemonSet'
import { useAllSets, useCardsOfSetGroup } from '../../util/api/pokemonTGC/hooks'
import { isSideSet, mainSetIdOf } from '../../util/api/pokemonTGC/setGroups'
import { useCardNavigation } from '../../util/ui/cards/useCardNavigation'
import { useVisibleCards } from '../../util/ui/cards/useVisibleCards'
import { useStrings } from '../../util/ui/language/LanguageProvider'
import { useDocumentTitle, useOpenCardName } from '../../util/ui/useDocumentTitle'
import { useIsMobile } from '../../util/ui/useIsMobile'
import CardList from './CardList/CardList'
import { formatSetReleaseDate } from '../../util/format/date'
import CardListStatus from './CardListStatus'
import PokemonSuggestions from '../Pokemon/PokemonSuggestions'
import pageStyles from '../Page.module.scss'
import styles from './Market.module.scss'
import SetSelector from './Selector/SetSelector'

export default function Market() {
  const { setHeaderItem, setBusy } = useContext(HeaderContext)
  const t = useStrings()

  const [searchParams, setSearchParams] = useSearchParams()
  const selectedSetId = searchParams.get('set') ?? undefined
  const baseParams = useMemo(() => (selectedSetId == undefined ? undefined : { set: selectedSetId }), [selectedSetId])
  const { openCardId, openCard, stepToCard, closeCard } = useCardNavigation(baseParams)

  const [chosenPokemonSeries, setChosenPokemonSeries] = useState<PokemonTCGSeries | undefined>(undefined)

  const { data: sets, isFetching: areSetsFetching, error: setsError } = useAllSets()
  const selectedSet = sets?.find((set) => set.id == selectedSetId)
  const currentlySelectedPokemonSet = selectedSet?.name
  const currentlySelectedPokemonSeries = selectedSet?.series ?? chosenPokemonSeries
  const { data: cards, isFetching: areCardsFetching, error: cardsError } = useCardsOfSetGroup(selectedSet?.id)

  useEffect(() => {
    if (selectedSetId == undefined || !isSideSet(selectedSetId)) {
      return
    }
    const params = new URLSearchParams(searchParams)
    params.set('set', mainSetIdOf(selectedSetId))
    setSearchParams(params, { replace: true })
  }, [selectedSetId, searchParams, setSearchParams])
  const visibleCards = useVisibleCards(cards)
  useDocumentTitle(useOpenCardName(toCardEntries(cards ?? []), openCardId), selectedSet?.name)

  const isFetching = areSetsFetching || areCardsFetching
  const isMobile = useIsMobile()

  const selectEra = useCallback(
    (series: PokemonTCGSeries) => {
      setChosenPokemonSeries(series)
      setSearchParams({})
    },
    [setSearchParams]
  )

  const selectSet = useCallback(
    (set: PokemonSet) => {
      window.scrollTo(0, 0)
      setSearchParams({ set: set.id })
    },
    [setSearchParams]
  )

  useEffect(() => {
    setHeaderItem(
      <SetSelector
        selectedSeries={currentlySelectedPokemonSeries}
        selectedSet={selectedSet}
        onSelectEra={selectEra}
        onSelectSet={selectSet}
      />
    )
  }, [setHeaderItem, selectedSet, currentlySelectedPokemonSeries, selectEra, selectSet])

  useEffect(() => {
    setBusy(isFetching)
  }, [setBusy, isFetching])

  useEffect(() => () => setBusy(false), [setBusy])

  return (
    <div className={styles.market}>
      <div className={`${pageStyles.backdrop} ${pageStyles.backdropSets}`} aria-hidden='true' />
      <PokemonSuggestions excludedSetId={selectedSet?.id} hasLocalResults={(visibleCards?.length ?? 0) > 0} />
      <CardListStatus
        hasSelectedEra={currentlySelectedPokemonSeries != undefined}
        hasSelectedSet={currentlySelectedPokemonSet != undefined}
        isFetching={isFetching}
        error={cardsError ?? setsError}
        cardCount={cards?.length ?? 0}
        hasNoSearchMatches={(cards?.length ?? 0) > 0 && visibleCards?.length == 0}
      />

      {!isFetching && cards != undefined && (cards.length == 0 || visibleCards?.length != 0) && (
        <CardsValue
          entries={toCardEntries(cards)}
          label={t.setValue}
          meta={selectedSet && { label: t.released, value: formatSetReleaseDate(selectedSet.releaseDate, t) }}
        />
      )}

      <div className={styles.cardListWrapper}>
        <CardList
          entries={toCardEntries(visibleCards ?? [])}
          openCardId={openCardId}
          onOpenCard={openCard}
          onStepToCard={stepToCard}
          onCloseCard={closeCard}
        />
      </div>
      {isMobile && <SearchToggle floating />}
    </div>
  )
}
