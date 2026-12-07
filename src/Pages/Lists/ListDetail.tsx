import { useContext, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CopyButton } from '../../Components/CopyButton/CopyButton'
import InfoHint from '../../Components/InfoHint/InfoHint'
import ListTabs from '../../Components/ListTabs/ListTabs'
import { HeaderContext } from '../../Header/HeaderProvider'
import SearchToggle from '../../Header/SearchToggle/SearchToggle'
import { useCardsOfSets, useEurPerUsd } from '../../util/api/pokemonTGC/hooks'
import { PokemonCard } from '../../util/api/pokemonTGC/model/PokemonCard'
import { AuthContext } from '../../util/auth/AuthProvider'
import { DisplayPrice, printDisplayPrice } from '../../util/cardPrice'
import { formatPrice, toEur } from '../../util/format/price'
import { LanguageContext, localizedName, useStrings } from '../../util/ui/language/LanguageProvider'
import { ListsContext } from '../../util/ui/lists/ListsProvider'
import { ListItem, maxQuantity } from '../../util/ui/lists/ShoppingList'
import { matchesSearch, SearchContext } from '../../util/ui/search/SearchProvider'
import { useDocumentTitle } from '../../util/ui/useDocumentTitle'
import { useIsMobile } from '../../util/ui/useIsMobile'
import PokemonSuggestions from '../Pokemon/PokemonSuggestions'
import pageStyles from '../Page.module.scss'
import ListSettingsDialog from './ListSettingsDialog'
import styles from './Lists.module.scss'

interface Row {
  item: ListItem
  card?: PokemonCard
  price?: DisplayPrice
}

interface Summary {
  count: number
  total: number
  rowCount: number
  pricedCount: number
  convertedCount: number
}

interface Group extends Summary {
  person: string
  rows: Row[]
}

const noItems: ListItem[] = []

const summarize = (rows: Row[], eurPerUsd: number): Summary => {
  const priced = rows.flatMap((row) => (row.price == undefined ? [] : [{ qty: row.item.qty, price: row.price }]))
  return {
    count: rows.reduce((sum, row) => sum + row.item.qty, 0),
    total: priced.reduce((sum, { qty, price }) => sum + toEur(price.amount, price.currency, eurPerUsd) * qty, 0),
    rowCount: rows.length,
    pricedCount: priced.length,
    convertedCount: priced.filter(({ price }) => price.currency == 'USD').length
  }
}

const cardKey = (item: ListItem): string => (item.print == undefined ? item.cardId : `${item.cardId}#${item.print}`)

const cardLink = (item: ListItem): string => `/market?${new URLSearchParams({ set: item.setId, card: cardKey(item) }).toString()}`

const exportLine = (row: Row): string => {
  const card = row.card
  if (card == undefined) {
    return `${row.item.qty}× ${row.item.cardId}`
  }
  const details = [`${card.set.name} ${card.number}`, row.item.print].filter((part) => part != undefined).join(', ')
  return `${row.item.qty}× ${card.name} (${details})`
}

export default function ListDetail() {
  const { id = '' } = useParams()
  const { setHeaderItem, setBusy } = useContext(HeaderContext)
  const { status, signIn } = useContext(AuthContext)
  const { lists, isLoading, error } = useContext(ListsContext)
  const { query } = useContext(SearchContext)
  const isMobile = useIsMobile()
  const navigate = useNavigate()
  const eurPerUsd = useEurPerUsd()
  const t = useStrings()
  const [isEditing, setEditing] = useState(false)

  const list = lists.find((entry) => entry.id == id)
  const items = list?.items ?? noItems

  const setIds = useMemo(() => [...new Set(items.map((item) => item.setId))], [items])
  const setQueries = useCardsOfSets(setIds)
  const isFetching = setQueries.some((setQuery) => setQuery.isFetching)
  const cardsById = useMemo(
    () => new Map(setQueries.flatMap((setQuery) => setQuery.data ?? []).map((card) => [card.id, card])),
    [setQueries]
  )

  const groups = useMemo((): Group[] => {
    if (list == undefined) {
      return []
    }
    const people = [...new Set([...list.people, ...list.items.map((item) => item.person)])]
    return people.map((person) => {
      const rows = list.items
        .filter((item) => item.person == person)
        .map((item): Row => {
          const card = cardsById.get(item.cardId)
          return { item, card, price: card == undefined ? undefined : printDisplayPrice(card, item.print) }
        })
      return { person, rows, ...summarize(rows, eurPerUsd) }
    })
  }, [list, cardsById, eurPerUsd])

  const total = useMemo(
    () =>
      summarize(
        groups.flatMap((group) => group.rows),
        eurPerUsd
      ),
    [groups, eurPerUsd]
  )

  const exportText = useMemo(
    () =>
      groups
        .filter((group) => group.rows.length > 0)
        .map((group) => [group.person, ...group.rows.map(exportLine)].join('\n'))
        .join('\n\n'),
    [groups]
  )

  const visibleGroups = useMemo(
    () =>
      groups
        .map((group) => ({
          ...group,
          rows: group.rows.filter((row) => (row.card == undefined ? query.trim() == '' : matchesSearch(row.card, query)))
        }))
        .filter((group) => group.rows.length > 0),
    [groups, query]
  )

  useDocumentTitle(list?.name, t.lists)

  useEffect(() => {
    setHeaderItem(undefined)
  }, [setHeaderItem])

  useEffect(() => {
    setBusy(isLoading || isFetching)
  }, [setBusy, isLoading, isFetching])

  useEffect(() => () => setBusy(false), [setBusy])

  const rate = formatPrice(eurPerUsd)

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
            {exportText != '' && <CopyButton value={exportText} label={t.copyListAsText} />}
          </div>
          {error && (
            <div className={styles.error} role='alert'>
              {t.listsErrors[error]}
            </div>
          )}
          {!isFetching && total.pricedCount > 0 && (
            <div className={styles.summary}>
              {groups.length > 1 &&
                groups.map((group) => (
                  <div key={group.person} className={styles.summaryRow}>
                    <span className={styles.summaryLabel}>{group.person}</span>
                    <span className={styles.summaryMeta}>{t.cardCount(group.count)}</span>
                    <span className={styles.summaryAmount}>{formatPrice(group.total)}</span>
                  </div>
                ))}
              <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
                <span className={styles.summaryLabel}>{t.listTotal}</span>
                <span className={styles.summaryMeta}>{t.cardCount(total.count)}</span>
                <span className={styles.summaryAmount}>{formatPrice(total.total)}</span>
                {(total.pricedCount < total.rowCount || total.convertedCount > 0) && (
                  <InfoHint label={t.priceDetails}>
                    {total.pricedCount < total.rowCount && <span>{t.pricedOf(total.pricedCount, total.rowCount)}</span>}
                    {total.convertedCount > 0 && <span>{t.convertedFromUsd(total.convertedCount)}</span>}
                    {total.convertedCount > 0 && rate && <span>{t.usdConversionRate(rate)}</span>}
                  </InfoHint>
                )}
              </div>
            </div>
          )}
          {list.items.length == 0 ? (
            <div className={styles.message}>
              <div className={styles.headline}>{t.listEmpty}</div>
              <div className={styles.detail}>{t.listEmptyHint}</div>
            </div>
          ) : (
            !isFetching &&
            visibleGroups.map((group) => (
              <section key={group.person} className={styles.group}>
                <h2 className={styles.groupHeadline}>
                  <span>{group.person}</span>
                  <span className={styles.summaryMeta}>{t.cardCount(group.count)}</span>
                </h2>
                <ul className={styles.rows}>
                  {group.rows.map((row) => (
                    <ListRow key={row.item.id} listId={list.id} people={list.people} row={row} />
                  ))}
                </ul>
              </section>
            ))
          )}
          {isEditing && <ListSettingsDialog list={list} onDismiss={() => setEditing(false)} onDeleted={() => navigate('/lists')} />}
        </>
      )}
      {isMobile && <SearchToggle floating />}
    </div>
  )
}

interface ListRowProps {
  listId: string
  people: string[]
  row: Row
}

function ListRow({ listId, people, row }: ListRowProps) {
  const { setQuantity, setBought, setPerson, removeItem } = useContext(ListsContext)
  const { germanNames } = useContext(LanguageContext)
  const t = useStrings()
  const { item, card, price } = row
  const name = card == undefined ? item.cardId : localizedName(card, germanNames)
  const meta =
    card == undefined ? undefined : [`${localizedName(card.set, germanNames)} · ${card.number}`, item.print].filter(Boolean).join(' · ')
  const priceLabel = price == undefined ? undefined : `${item.qty > 1 ? `${item.qty} × ` : ''}${formatPrice(price.amount, price.currency)}`

  return (
    <li className={item.bought ? `${styles.row} ${styles.bought}` : styles.row}>
      <Link className={styles.thumb} to={cardLink(item)} tabIndex={-1} aria-hidden='true'>
        {card?.images.small != undefined && <img src={card.images.small} alt='' loading='lazy' />}
      </Link>
      <div className={styles.info}>
        <Link className={styles.name} to={cardLink(item)}>
          {name}
        </Link>
        {meta != undefined && <span className={styles.meta}>{meta}</span>}
        {priceLabel != undefined &&
          (price?.url == undefined ? (
            <span className={styles.price}>{priceLabel}</span>
          ) : (
            <a className={styles.price} href={price.url} target='_blank' rel='noreferrer'>
              {priceLabel}
            </a>
          ))}
      </div>
      <div className={styles.controls}>
        <div className={styles.stepper}>
          <button
            type='button'
            className={styles.stepButton}
            aria-label={t.oneLess}
            disabled={item.qty <= 1}
            onClick={() => setQuantity(listId, item.id, item.qty - 1)}
          >
            −
          </button>
          <span className={styles.quantity}>{item.qty}</span>
          <button
            type='button'
            className={styles.stepButton}
            aria-label={t.oneMore}
            disabled={item.qty >= maxQuantity}
            onClick={() => setQuantity(listId, item.id, item.qty + 1)}
          >
            +
          </button>
        </div>
        {people.length > 1 && (
          <select
            className={styles.select}
            aria-label={t.listFor}
            value={item.person}
            onChange={(event) => setPerson(listId, item.id, event.target.value)}
          >
            {(people.includes(item.person) ? people : [item.person, ...people]).map((person) => (
              <option key={person} value={person}>
                {person}
              </option>
            ))}
          </select>
        )}
        <label className={styles.boughtToggle}>
          <input type='checkbox' checked={item.bought} onChange={(event) => setBought(listId, item.id, event.target.checked)} />
          <span>{t.bought}</span>
        </label>
        <button
          type='button'
          className={styles.removeButton}
          aria-label={t.removeFromList(name)}
          onClick={() => removeItem(listId, item.id)}
        >
          ×
        </button>
      </div>
    </li>
  )
}
