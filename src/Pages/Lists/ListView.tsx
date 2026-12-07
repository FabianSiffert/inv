import { useContext, useMemo } from 'react'
import InfoHint from '../../Components/InfoHint/InfoHint'
import { useCardsOfSets, useEurPerUsd } from '../../util/api/pokemonTGC/hooks'
import { CardEntry, PokemonCard } from '../../util/api/pokemonTGC/model/PokemonCard'
import { DisplayPrice, printDisplayPrice } from '../../util/cardPrice'
import { formatPrice, toEur } from '../../util/format/price'
import { LanguageContext, localizedName, useStrings } from '../../util/ui/language/LanguageProvider'
import { ListsContext } from '../../util/ui/lists/ListsProvider'
import { isFullyBought, ListItem, maxQuantity, ShoppingList } from '../../util/ui/lists/ShoppingList'
import { noBaseParams, useCardNavigation } from '../../util/ui/cards/useCardNavigation'
import { matchesSearch, SearchContext } from '../../util/ui/search/SearchProvider'
import { useIsMobile } from '../../util/ui/useIsMobile'
import { CardDetails, CardNavigationProps } from '../Market/CardList/Components/CardDetails/CardDetails'
import { MobileCardDetails } from '../Market/CardList/Components/MobileCardDetails/MobileCardDetails'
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

export interface ListContent {
  groups: Group[]
  visibleGroups: Group[]
  total: Summary
  exportText: string
  isFetching: boolean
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

const exportLine = (row: Row): string => {
  const card = row.card
  if (card == undefined) {
    return `${row.item.qty}× ${row.item.cardId}`
  }
  const details = [`${card.set.name} ${card.number}`, row.item.print].filter((part) => part != undefined).join(', ')
  return `${row.item.qty}× ${card.name} (${details})`
}

export const useListContent = (list: ShoppingList | undefined): ListContent => {
  const { query } = useContext(SearchContext)
  const eurPerUsd = useEurPerUsd()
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

  return { groups, visibleGroups, total, exportText, isFetching }
}

interface ListViewProps {
  list: ShoppingList
  content: ListContent
  readOnly?: boolean
}

export function ListView({ list, content, readOnly = false }: ListViewProps) {
  const eurPerUsd = useEurPerUsd()
  const t = useStrings()
  const { groups, visibleGroups, total, isFetching } = content
  const rate = formatPrice(eurPerUsd)
  const isMobile = useIsMobile()
  const { openCardId, openCard, stepToCard, closeCard } = useCardNavigation(noBaseParams)

  const entries = useMemo(() => {
    const byKey = new Map<string, CardEntry>()
    for (const row of visibleGroups.flatMap((group) => group.rows)) {
      const key = cardKey(row.item)
      if (row.card != undefined && !byKey.has(key)) {
        byKey.set(key, row.item.print == undefined ? { card: row.card } : { card: row.card, print: row.item.print })
      }
    }
    return [...byKey.entries()]
  }, [visibleGroups])

  const openIndex = entries.findIndex(([key]) => key == openCardId)
  const openEntry = entries[openIndex]?.[1]
  const previousKey = entries[openIndex - 1]?.[0]
  const nextKey = entries[openIndex + 1]?.[0]
  const navigation: CardNavigationProps | undefined =
    openIndex < 0
      ? undefined
      : {
          position: openIndex + 1,
          count: entries.length,
          onPrevious: previousKey == undefined ? undefined : () => stepToCard(previousKey),
          onNext: nextKey == undefined ? undefined : () => stepToCard(nextKey)
        }

  return (
    <>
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
          {!readOnly && <div className={styles.detail}>{t.listEmptyHint}</div>}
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
                <ListRow
                  key={row.item.id}
                  listId={list.id}
                  people={list.people}
                  row={row}
                  readOnly={readOnly}
                  onOpen={() => openCard(cardKey(row.item))}
                />
              ))}
            </ul>
          </section>
        ))
      )}
      {openEntry != undefined &&
        (isMobile ? (
          <MobileCardDetails card={openEntry.card} print={openEntry.print} navigation={navigation} onClose={closeCard} />
        ) : (
          <CardDetails card={openEntry.card} print={openEntry.print} navigation={navigation} onClose={closeCard} />
        ))}
    </>
  )
}

interface ListRowProps {
  listId: string
  people: string[]
  row: Row
  readOnly: boolean
  onOpen: () => void
}

function ListRow({ listId, people, row, readOnly, onOpen }: ListRowProps) {
  const { germanNames } = useContext(LanguageContext)
  const t = useStrings()
  const { item, card, price } = row
  const name = card == undefined ? item.cardId : localizedName(card, germanNames)
  const meta =
    card == undefined ? undefined : [`${localizedName(card.set, germanNames)} · ${card.number}`, item.print].filter(Boolean).join(' · ')
  const priceLabel = price == undefined ? undefined : `${item.qty > 1 ? `${item.qty} × ` : ''}${formatPrice(price.amount, price.currency)}`

  return (
    <li className={isFullyBought(item) ? `${styles.row} ${styles.bought}` : styles.row}>
      <button type='button' className={styles.thumb} tabIndex={-1} aria-hidden='true' disabled={card == undefined} onClick={onOpen}>
        {card?.images.small != undefined && <img src={card.images.small} alt='' loading='lazy' />}
      </button>
      <div className={styles.info}>
        {card == undefined ? (
          <span className={styles.title}>
            <span className={styles.name}>{name}</span>
          </span>
        ) : (
          <button type='button' className={styles.title} onClick={onOpen}>
            <span className={styles.name}>{name}</span>
            {meta != undefined && <span className={styles.meta}>{meta}</span>}
          </button>
        )}
        {priceLabel != undefined &&
          (price?.url == undefined ? (
            <span className={styles.price}>{priceLabel}</span>
          ) : (
            <a className={styles.price} href={price.url} target='_blank' rel='noreferrer'>
              {priceLabel}
            </a>
          ))}
      </div>
      {readOnly ? (
        <div className={styles.controls}>
          <span className={styles.quantity}>{`${item.qty}×`}</span>
          {isFullyBought(item) && <span className={styles.boughtTag}>{t.bought}</span>}
        </div>
      ) : (
        <ListRowControls listId={listId} people={people} item={item} name={name} />
      )}
    </li>
  )
}

interface ListRowControlsProps {
  listId: string
  people: string[]
  item: ListItem
  name: string
}

function ListRowControls({ listId, people, item, name }: ListRowControlsProps) {
  const { setQuantity, setBoughtQuantity, setPerson, removeItem } = useContext(ListsContext)
  const t = useStrings()

  return (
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
        <input
          type='checkbox'
          checked={isFullyBought(item)}
          onChange={(event) => setBoughtQuantity(listId, item.id, event.target.checked ? item.qty : 0)}
        />
        <span>{t.bought}</span>
      </label>
      <button type='button' className={styles.removeButton} aria-label={t.removeFromList(name)} onClick={() => removeItem(listId, item.id)}>
        ×
      </button>
    </div>
  )
}
