import { useCallback, useContext, useEffect, useMemo } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { HeaderContext } from '../../Header/HeaderProvider'
import SearchToggle from '../../Header/SearchToggle/SearchToggle'
import { useCardsOfPokemon, usePokemonIndex } from '../../util/api/pokemonTGC/hooks'
import { Pokemon as PokemonEntry, pokemonPath, spriteUrl } from '../../util/api/pokemonTGC/model/Pokemon'
import { toCardEntries } from '../../util/api/pokemonTGC/model/PokemonCard'
import { noBaseParams, useCardNavigation } from '../../util/ui/cards/useCardNavigation'
import { useVisibleCards } from '../../util/ui/cards/useVisibleCards'
import { LanguageContext, localizedName, useStrings } from '../../util/ui/language/LanguageProvider'
import { SearchContext } from '../../util/ui/search/SearchProvider'
import { useDocumentTitle, useOpenCardName } from '../../util/ui/useDocumentTitle'
import { useIsMobile } from '../../util/ui/useIsMobile'
import CardList from '../Market/CardList/CardList'
import CardListStatus from '../Market/CardListStatus'
import EvolutionChain from './EvolutionChain'
import { Generation, generationByNumber, generationLabel, generationOfPokemon, generationPath, isInGeneration } from './generations'
import PokedexSelector from './PokedexSelector'
import styles from '../Page.module.scss'
import PokemonGrid from './PokemonGrid'
import { matchingPokemon } from './pokemonSearch'
import PokemonSuggestions from './PokemonSuggestions'

export default function Pokemon() {
  const { setHeaderItem, setBusy } = useContext(HeaderContext)
  const isMobile = useIsMobile()

  const params = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const pokedexNumber = params.pokedexNumber == undefined ? undefined : Number(params.pokedexNumber)
  const hasInvalidNumber = pokedexNumber != undefined && !(Number.isInteger(pokedexNumber) && pokedexNumber > 0)
  const selectedGeneration =
    pokedexNumber != undefined ? generationOfPokemon(pokedexNumber) : generationByNumber(Number(searchParams.get('generation')))

  const { data: pokemonIndex, isFetching: isIndexFetching, error: indexError } = usePokemonIndex()
  const { data: cards, isFetching: areCardsFetching, error: cardsError } = useCardsOfPokemon(hasInvalidNumber ? undefined : pokedexNumber)
  const isFetching = isIndexFetching || areCardsFetching

  const selectGeneration = useCallback(
    (generation: Generation) => {
      window.scrollTo(0, 0)
      navigate(generationPath(generation))
    },
    [navigate]
  )

  const selectPokemon = useCallback(
    (number: number) => {
      window.scrollTo(0, 0)
      navigate(pokemonPath(number))
    },
    [navigate]
  )

  useEffect(() => {
    setHeaderItem(
      <PokedexSelector
        pokemon={pokemonIndex}
        selectedGeneration={selectedGeneration}
        selectedNumber={pokedexNumber}
        onSelectGeneration={selectGeneration}
        onSelectPokemon={selectPokemon}
      />
    )
  }, [setHeaderItem, pokemonIndex, selectedGeneration, pokedexNumber, selectGeneration, selectPokemon])

  useEffect(() => {
    setBusy(isFetching)
  }, [setBusy, isFetching])

  useEffect(() => () => setBusy(false), [setBusy])

  if (hasInvalidNumber) {
    return <Navigate to='/pokemon' replace />
  }

  return (
    <div className={styles.page}>
      <div className={`${styles.backdrop} ${styles.backdropPokemon}`} aria-hidden='true' />
      {pokedexNumber == undefined ? (
        <GenerationOverview generation={selectedGeneration} pokemonIndex={pokemonIndex} isFetching={isIndexFetching} error={indexError} />
      ) : (
        <PokemonCards
          pokemon={pokemonIndex?.find((entry) => entry.number == pokedexNumber)}
          pokemonIndex={pokemonIndex}
          generation={selectedGeneration}
          cards={cards}
          pokedexNumber={pokedexNumber}
          isFetching={isFetching}
          error={cardsError ?? indexError}
        />
      )}
      {isMobile && <SearchToggle floating />}
    </div>
  )
}

interface GenerationOverviewProps {
  generation?: Generation
  pokemonIndex?: PokemonEntry[]
  isFetching: boolean
  error: unknown
}

function GenerationOverview(props: GenerationOverviewProps) {
  const { germanNames } = useContext(LanguageContext)
  const t = useStrings()
  const { query } = useContext(SearchContext)
  const { generation, pokemonIndex } = props
  useDocumentTitle(generation && generationLabel(generation, germanNames))

  const pokemonOfGeneration = useMemo(
    () => (generation == undefined ? [] : (pokemonIndex ?? []).filter((entry) => isInGeneration(entry.number, generation))),
    [pokemonIndex, generation]
  )
  const visiblePokemon = useMemo(() => matchingPokemon(pokemonOfGeneration, query, germanNames), [pokemonOfGeneration, query, germanNames])

  if (generation == undefined) {
    return (
      <>
        <PokemonSuggestions />
        <div className={styles.status}>
          <div className={styles.hint}>
            <div className={styles.headline}>{t.welcomePokedex}</div>
            <div className={styles.detail}>{t.pokedexHint}</div>
          </div>
        </div>
      </>
    )
  }

  if (props.error != null) {
    return (
      <CardListStatus
        hasSelectedEra
        hasSelectedSet
        isFetching={props.isFetching}
        error={props.error}
        cardCount={0}
        hasNoSearchMatches={false}
      />
    )
  }

  return (
    <>
      <div className={styles.pageTitle}>
        <h1 className={styles.pageHeadline}>{generationLabel(generation, germanNames)}</h1>
        {pokemonOfGeneration.length > 0 && <span className={styles.pageCount}>{t.pokemonCount(pokemonOfGeneration.length)}</span>}
      </div>
      {pokemonOfGeneration.length > 0 && visiblePokemon.length == 0 && (
        <div className={styles.status}>
          <div className={styles.headline}>{t.noMatchingPokemon}</div>
          <div className={styles.detail}>{t.noMatchingPokemonHint}</div>
        </div>
      )}
      <div className={styles.listWrapper}>
        <PokemonGrid pokemon={visiblePokemon} />
      </div>
    </>
  )
}

interface PokemonCardsProps {
  pokemon?: PokemonEntry
  pokemonIndex?: PokemonEntry[]
  generation?: Generation
  cards?: ReturnType<typeof useCardsOfPokemon>['data']
  pokedexNumber: number
  isFetching: boolean
  error: unknown
}

function PokemonCards(props: PokemonCardsProps) {
  const { germanNames } = useContext(LanguageContext)
  const t = useStrings()
  const { pokemon, generation, cards } = props
  const visibleCards = useVisibleCards(cards)
  const { openCardId, openCard, stepToCard, closeCard } = useCardNavigation(noBaseParams)
  useDocumentTitle(useOpenCardName(toCardEntries(cards ?? []), openCardId), pokemon && localizedName(pokemon, germanNames))

  return (
    <>
      {generation && (
        <div className={styles.backLinkRow}>
          <Link className={styles.backLink} to={generationPath(generation)} onClick={() => window.scrollTo(0, 0)}>
            <span aria-hidden='true'>←</span> {generationLabel(generation, germanNames)}
          </Link>
        </div>
      )}
      <PokemonSuggestions excludedNumber={props.pokedexNumber} hasLocalResults={(visibleCards?.length ?? 0) > 0} />
      {pokemon && (
        <div className={styles.pageTitle}>
          <img
            key={pokemon.number}
            className={`${styles.sprite} ${styles.spriteLarge}`}
            src={spriteUrl(pokemon.number)}
            alt=''
            onError={(event) => (event.currentTarget.hidden = true)}
          />
          <div className={styles.pageHeadlineStack}>
            <h1 className={styles.pageHeadline}>{localizedName(pokemon, germanNames)}</h1>
            <span className={styles.pageMeta}>
              #{pokemon.number.toString().padStart(4, '0')} · {t.cardCount(pokemon.cardCount)}
            </span>
          </div>
        </div>
      )}
      {pokemon && props.pokemonIndex && <EvolutionChain pokemon={pokemon} pokemonIndex={props.pokemonIndex} />}
      <CardListStatus
        hasSelectedEra
        hasSelectedSet
        isFetching={props.isFetching}
        error={props.error}
        cardCount={cards?.length ?? 0}
        hasNoSearchMatches={(cards?.length ?? 0) > 0 && visibleCards?.length == 0}
      />
      <div className={styles.listWrapper}>
        <CardList
          entries={toCardEntries(visibleCards ?? [])}
          openCardId={openCardId}
          onOpenCard={openCard}
          onStepToCard={stepToCard}
          onCloseCard={closeCard}
        />
      </div>
    </>
  )
}
