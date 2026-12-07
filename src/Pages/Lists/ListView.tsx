import { useContext, useMemo, useState } from 'react'
import InfoHint from '../../Components/InfoHint/InfoHint'
import { useCardsOfSets, useEurPerUsd } from '../../util/api/pokemonTGC/hooks'
import { CardEntry, PokemonCard } from '../../util/api/pokemonTGC/model/PokemonCard'
import { DisplayPrice, printDisplayPrice } from '../../util/cardPrice'
import { formatPrice, toEur } from '../../util/format/price'
import { useImageOverride } from '../../util/overrides/cardOverrides'
import { noBaseParams, useCardNavigation } from '../../util/ui/cards/useCardNavigation'
import { LanguageContext, localizedName, useStrings } from '../../util/ui/language/LanguageProvider'
import { ListsContext } from '../../util/ui/lists/ListsProvider'
import { ListItem, ShoppingList } from '../../util/ui/lists/ShoppingList'
import { matchesSearch, SearchContext } from '../../util/ui/search/SearchProvider'
import { useIsMobile } from '../../util/ui/useIsMobile'
import { CardDetails, CardNavigationProps } from '../Market/CardList/Components/CardDetails/CardDetails'
import { CardImage } from '../Market/CardList/Components/CardImage/CardImage'
import { MobileCardDetails } from '../Market/CardList/Components/MobileCardDetails/MobileCardDetails'
import styles from './Lists.module.scss'
import { AddPersonButtons, PersonAvatar, personColorAt, PersonLine } from './PersonLine'
import { CheckGlyph, ProgressRing } from './ProgressRing'
import RemoveCardDialog from './RemoveCardDialog'

interface CardRow {
  key: string
  cardId: string
  setId: string
  print?: string
  card?: PokemonCard
  price?: DisplayPrice
  items: ListItem[]
  qty: number
  boughtQty: number
  addedAt: number
}

interface PersonSummary {
  person: string
  color: string
  count: number
  boughtCount: number
  total: number
}

interface TotalSummary {
  count: number
  boughtCount: number
  total: number
  rowCount: number
  pricedCount: number
  convertedCount: number
}

export interface ListContent {
  rows: CardRow[]
  visibleRows: CardRow[]
  people: PersonSummary[]
  total: TotalSummary
  exportText: string
  isFetching: boolean
  selectedPerson?: string
  selectPerson: (person: string | undefined) => void
  colorOf: (person: string) => string
}

const noItems: ListItem[] = []

const cardKey = (item: Pick<ListItem, 'cardId' | 'print'>): string =>
  item.print == undefined ? item.cardId : `${item.cardId}#${item.print}`

const isRowDone = (row: Pick<CardRow, 'qty' | 'boughtQty'>): boolean => row.boughtQty >= row.qty

const exportLine = (row: CardRow, showPeople: boolean): string | undefined => {
  const remaining = row.qty - row.boughtQty
  if (remaining <= 0) {
    return undefined
  }
  const details =
    row.card == undefined
      ? undefined
      : [`${row.card.set.name} ${row.card.number}`, row.print].filter((part) => part != undefined).join(', ')
  const name = row.card == undefined ? row.cardId : `${row.card.name} (${details})`
  const people = row.items
    .filter((item) => item.qty > item.boughtQty)
    .map((item) => `${item.person} ${item.qty - item.boughtQty}`)
    .join(', ')
  return showPeople ? `${remaining}× ${name} — ${people}` : `${remaining}× ${name}`
}

export const useListContent = (list: ShoppingList | undefined): ListContent => {
  const { query } = useContext(SearchContext)
  const eurPerUsd = useEurPerUsd()
  const [chosenPerson, setChosenPerson] = useState<string | undefined>(undefined)
  const items = list?.items ?? noItems

  const setIds = useMemo(() => [...new Set(items.map((item) => item.setId))], [items])
  const setQueries = useCardsOfSets(setIds)
  const isFetching = setQueries.some((setQuery) => setQuery.isFetching)
  const cardsById = useMemo(
    () => new Map(setQueries.flatMap((setQuery) => setQuery.data ?? []).map((card) => [card.id, card])),
    [setQueries]
  )

  const personOrder = useMemo(
    () => (list == undefined ? [] : [...new Set([...list.people, ...list.items.map((item) => item.person)])]),
    [list]
  )

  const colorOf = useMemo(() => {
    const colors = new Map(personOrder.map((person, index) => [person, personColorAt(index)]))
    return (person: string) => colors.get(person) ?? personColorAt(personOrder.length)
  }, [personOrder])

  const rows = useMemo((): CardRow[] => {
    const byKey = new Map<string, CardRow>()
    for (const item of items) {
      const key = cardKey(item)
      const row = byKey.get(key)
      if (row != undefined) {
        row.items.push(item)
        row.qty += item.qty
        row.boughtQty += item.boughtQty
        row.addedAt = Math.min(row.addedAt, item.addedAt)
        continue
      }
      const card = cardsById.get(item.cardId)
      byKey.set(key, {
        key,
        cardId: item.cardId,
        setId: item.setId,
        print: item.print,
        card,
        price: card == undefined ? undefined : printDisplayPrice(card, item.print),
        items: [item],
        qty: item.qty,
        boughtQty: item.boughtQty,
        addedAt: item.addedAt
      })
    }
    return [...byKey.values()]
      .map((row) => ({ ...row, items: [...row.items].sort((a, b) => personOrder.indexOf(a.person) - personOrder.indexOf(b.person)) }))
      .sort((a, b) => Number(isRowDone(a)) - Number(isRowDone(b)) || a.addedAt - b.addedAt)
  }, [items, cardsById, personOrder])

  const people = useMemo((): PersonSummary[] => {
    const priceOf = new Map(rows.map((row) => [row.key, row.price]))
    return personOrder.map((person) => {
      const personItems = items.filter((item) => item.person == person)
      return {
        person,
        color: colorOf(person),
        count: personItems.reduce((sum, item) => sum + item.qty, 0),
        boughtCount: personItems.reduce((sum, item) => sum + item.boughtQty, 0),
        total: personItems.reduce((sum, item) => {
          const price = priceOf.get(cardKey(item))
          return price == undefined ? sum : sum + toEur(price.amount, price.currency, eurPerUsd) * item.qty
        }, 0)
      }
    })
  }, [rows, items, personOrder, colorOf, eurPerUsd])

  const total = useMemo((): TotalSummary => {
    const priced = rows.flatMap((row) => (row.price == undefined ? [] : [{ qty: row.qty, price: row.price }]))
    return {
      count: rows.reduce((sum, row) => sum + row.qty, 0),
      boughtCount: rows.reduce((sum, row) => sum + row.boughtQty, 0),
      total: priced.reduce((sum, { qty, price }) => sum + toEur(price.amount, price.currency, eurPerUsd) * qty, 0),
      rowCount: rows.length,
      pricedCount: priced.length,
      convertedCount: priced.filter(({ price }) => price.currency == 'USD').length
    }
  }, [rows, eurPerUsd])

  const exportText = useMemo(() => rows.flatMap((row) => exportLine(row, personOrder.length > 1) ?? []).join('\n'), [rows, personOrder])

  const selectedPerson = chosenPerson != undefined && personOrder.includes(chosenPerson) ? chosenPerson : undefined

  const visibleRows = useMemo(
    () =>
      rows.filter(
        (row) =>
          (selectedPerson == undefined || row.items.some((item) => item.person == selectedPerson)) &&
          (row.card == undefined ? query.trim() == '' : matchesSearch(row.card, query))
      ),
    [rows, selectedPerson, query]
  )

  return { rows, visibleRows, people, total, exportText, isFetching, selectedPerson, selectPerson: setChosenPerson, colorOf }
}

interface ListViewProps {
  list: ShoppingList
  content: ListContent
  readOnly?: boolean
}

export function ListView({ list, content, readOnly = false }: ListViewProps) {
  const t = useStrings()
  const isMobile = useIsMobile()
  const { visibleRows, total, isFetching } = content
  const { openCardId, openCard, stepToCard, closeCard } = useCardNavigation(noBaseParams)

  const entries = useMemo(
    () =>
      visibleRows.flatMap((row): [string, CardEntry][] =>
        row.card == undefined ? [] : [[row.key, row.print == undefined ? { card: row.card } : { card: row.card, print: row.print }]]
      ),
    [visibleRows]
  )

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
      {!isFetching && total.count > 0 && <ListSummary content={content} />}
      {list.items.length == 0 ? (
        <div className={styles.message}>
          <div className={styles.headline}>{t.listEmpty}</div>
          {!readOnly && <div className={styles.detail}>{t.listEmptyHint}</div>}
        </div>
      ) : (
        !isFetching && (
          <ul className={styles.rows}>
            {visibleRows.map((row) => (
              <CardRowView
                key={row.key}
                list={list}
                row={row}
                colorOf={content.colorOf}
                readOnly={readOnly}
                onOpen={() => openCard(row.key)}
              />
            ))}
          </ul>
        )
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

function ListSummary({ content }: { content: ListContent }) {
  const t = useStrings()
  const eurPerUsd = useEurPerUsd()
  const { people, total, selectedPerson, selectPerson } = content
  const rate = formatPrice(eurPerUsd)
  const hasPrices = total.pricedCount > 0
  const progress = total.count == 0 ? 0 : Math.round((total.boughtCount / total.count) * 100)

  return (
    <div className={styles.summary}>
      {people.length > 1 && (
        <div className={styles.people}>
          {people.map((entry) => {
            const isSelected = entry.person == selectedPerson
            return (
              <button
                key={entry.person}
                type='button'
                className={isSelected ? `${styles.personCard} ${styles.personCardActive}` : styles.personCard}
                aria-pressed={isSelected}
                title={t.onlyCardsOf(entry.person)}
                onClick={() => selectPerson(isSelected ? undefined : entry.person)}
              >
                <PersonAvatar name={entry.person} color={entry.color} large />
                <span className={styles.personInfo}>
                  <span className={styles.personName}>{entry.person}</span>
                  <span className={styles.summaryMeta}>{t.boughtOf(entry.boughtCount, entry.count)}</span>
                </span>
                {hasPrices && <span className={styles.personAmount}>{formatPrice(entry.total)}</span>}
              </button>
            )
          })}
        </div>
      )}
      <div className={styles.totalRow}>
        <span className={styles.summaryLabel}>{t.listTotal}</span>
        <span className={styles.summaryMeta}>{t.cardCount(total.count)}</span>
        {hasPrices && <span className={styles.summaryAmount}>{formatPrice(total.total)}</span>}
        {hasPrices && (total.pricedCount < total.rowCount || total.convertedCount > 0) && (
          <InfoHint label={t.priceDetails}>
            {total.pricedCount < total.rowCount && <span>{t.pricedOf(total.pricedCount, total.rowCount)}</span>}
            {total.convertedCount > 0 && <span>{t.convertedFromUsd(total.convertedCount)}</span>}
            {total.convertedCount > 0 && rate && <span>{t.usdConversionRate(rate)}</span>}
          </InfoHint>
        )}
      </div>
      <div
        className={styles.progress}
        role='progressbar'
        aria-valuemin={0}
        aria-valuemax={total.count}
        aria-valuenow={total.boughtCount}
        aria-label={t.boughtOf(total.boughtCount, total.count)}
      >
        <span className={styles.progressTrack}>
          <span
            className={progress >= 100 ? `${styles.progressFill} ${styles.progressDone}` : styles.progressFill}
            style={{ width: `${progress}%` }}
          />
        </span>
        <span className={styles.summaryMeta}>{t.boughtOf(total.boughtCount, total.count)}</span>
      </div>
    </div>
  )
}

interface CardRowViewProps {
  list: ShoppingList
  row: CardRow
  colorOf: (person: string) => string
  readOnly: boolean
  onOpen: () => void
}

function CardRowView({ list, row, colorOf, readOnly, onOpen }: CardRowViewProps) {
  const { setCardBought, removeCard } = useContext(ListsContext)
  const { germanNames } = useContext(LanguageContext)
  const t = useStrings()
  const [isConfirmingRemove, setConfirmingRemove] = useState(false)
  const imageOverride = useImageOverride(row.cardId)?.source
  const { card, price } = row
  const isDone = isRowDone(row)
  const name = card == undefined ? row.cardId : localizedName(card, germanNames)
  const meta =
    card == undefined ? undefined : [`${localizedName(card.set, germanNames)} · ${card.number}`, row.print].filter(Boolean).join(' · ')
  const perCopy = price == undefined ? undefined : t.pricePerCopy(formatPrice(price.amount, price.currency) ?? '')
  const sum = price == undefined ? undefined : formatPrice(price.amount * row.qty, price.currency)
  const missingPeople = list.people
    .filter((person) => !row.items.some((item) => item.person == person))
    .map((person) => ({ person, color: colorOf(person) }))
  const ring = (
    <ProgressRing value={row.boughtQty} max={row.qty}>
      {isDone ? <CheckGlyph /> : row.boughtQty > 0 ? <span className={styles.ringCount}>{`${row.boughtQty}/${row.qty}`}</span> : null}
    </ProgressRing>
  )

  return (
    <li className={isDone ? `${styles.row} ${styles.bought}` : styles.row}>
      <button type='button' className={styles.thumb} tabIndex={-1} aria-hidden='true' disabled={card == undefined} onClick={onOpen}>
        {card != undefined && (
          <CardImage sources={[imageOverride, card.images.small]} alt='' pokedexNumber={card.nationalPokedexNumbers?.[0]} lazy />
        )}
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
        {perCopy != undefined &&
          (price?.url == undefined ? (
            <span className={styles.price}>{perCopy}</span>
          ) : (
            <a className={styles.price} href={price.url} target='_blank' rel='noreferrer'>
              {perCopy}
            </a>
          ))}
      </div>
      <div className={styles.lines}>
        {row.items.map((item) => (
          <PersonLine
            key={item.id}
            listId={list.id}
            item={item}
            color={colorOf(item.person)}
            readOnly={readOnly}
            isLastPerson={row.items.length == 1}
            onRemoveCard={() => setConfirmingRemove(true)}
          />
        ))}
        {!readOnly && card != undefined && missingPeople.length > 0 && (
          <AddPersonButtons listId={list.id} card={card} print={row.print} people={missingPeople} />
        )}
      </div>
      <div className={styles.aside}>
        <span className={styles.amount}>
          <span className={styles.amountQty}>{`×${row.qty}`}</span>
          {sum != undefined && <span className={styles.amountSum}>{sum}</span>}
        </span>
        {readOnly ? (
          <span className={styles.ringStatic} aria-label={t.boughtOf(row.boughtQty, row.qty)} title={t.boughtOf(row.boughtQty, row.qty)}>
            {ring}
          </span>
        ) : (
          <button
            type='button'
            className={styles.ringButton}
            aria-pressed={isDone}
            aria-label={isDone ? t.markNotBought : t.markBought}
            title={`${t.boughtOf(row.boughtQty, row.qty)} · ${isDone ? t.markNotBought : t.markBought}`}
            onClick={() => setCardBought(list.id, row.cardId, row.print, !isDone)}
          >
            {ring}
          </button>
        )}
        {!readOnly && (
          <button
            type='button'
            className={styles.removeButton}
            aria-label={t.removeFromList(name)}
            onClick={() => setConfirmingRemove(true)}
          >
            ×
          </button>
        )}
      </div>
      {isConfirmingRemove && (
        <RemoveCardDialog
          cardName={name}
          people={row.items.map((item) => item.person)}
          onDismiss={() => setConfirmingRemove(false)}
          onConfirm={() => {
            setConfirmingRemove(false)
            removeCard(list.id, row.cardId, row.print)
          }}
        />
      )}
    </li>
  )
}
