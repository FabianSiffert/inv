import {
  collection,
  deleteField,
  doc,
  DocumentData,
  FieldPath,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch
} from 'firebase/firestore'
import { firestore } from '../../firebase/app'
import { clampBought, clampQuantity, isSameCard, ListItem, SharedShoppingList, ShoppingList } from './ShoppingList'

interface StoredItem {
  cardId: string
  setId: string
  print?: string
  qty: number
  person: string
  boughtQty?: number
  bought?: boolean
  addedAt: number
}

export type NewListItem = Omit<ListItem, 'id'>

const listsCollection = (uid: string) => collection(firestore, 'users', uid, 'lists')

const listDocument = (uid: string, listId: string) => doc(firestore, 'users', uid, 'lists', listId)

const newId = (uid: string): string => doc(listsCollection(uid)).id

const listSharesCollection = collection(firestore, 'listShares')

const listShareDocument = (token: string) => doc(listSharesCollection, token)

const itemField = (itemId: string, field?: keyof StoredItem): FieldPath =>
  field == undefined ? new FieldPath('items', itemId) : new FieldPath('items', itemId, field)

const boughtUpdates = (itemId: string, boughtQty: number): unknown[] => [
  itemField(itemId, 'boughtQty'),
  boughtQty,
  itemField(itemId, 'bought'),
  deleteField()
]

const isStoredItem = (entry: unknown): entry is StoredItem => {
  const item = entry as StoredItem
  return (
    typeof item?.cardId == 'string' &&
    typeof item?.setId == 'string' &&
    typeof item?.qty == 'number' &&
    typeof item?.person == 'string' &&
    typeof item?.addedAt == 'number'
  )
}

const toItem = (id: string, stored: StoredItem): ListItem => {
  const qty = clampQuantity(stored.qty)
  const item: ListItem = {
    id,
    cardId: stored.cardId,
    setId: stored.setId,
    qty,
    person: stored.person,
    boughtQty: typeof stored.boughtQty == 'number' ? clampBought(stored.boughtQty, qty) : stored.bought == true ? qty : 0,
    addedAt: stored.addedAt
  }
  if (typeof stored.print == 'string') {
    item.print = stored.print
  }
  return item
}

const toStoredItem = (item: NewListItem): StoredItem => {
  const stored: StoredItem = {
    cardId: item.cardId,
    setId: item.setId,
    qty: clampQuantity(item.qty),
    person: item.person,
    boughtQty: clampBought(item.boughtQty, clampQuantity(item.qty)),
    addedAt: item.addedAt
  }
  if (item.print != undefined) {
    stored.print = item.print
  }
  return stored
}

const toList = (id: string, data: DocumentData): ShoppingList => ({
  id,
  ...(typeof data.shareToken == 'string' ? { shareToken: data.shareToken } : {}),
  name: typeof data.name == 'string' ? data.name : '',
  people: Array.isArray(data.people) ? data.people.filter((person): person is string => typeof person == 'string') : [],
  items: Object.entries((data.items ?? {}) as Record<string, unknown>)
    .filter((entry): entry is [string, StoredItem] => isStoredItem(entry[1]))
    .map(([itemId, stored]) => toItem(itemId, stored))
    .sort((a, b) => a.addedAt - b.addedAt),
  createdAt: typeof data.createdAt == 'number' ? data.createdAt : 0,
  updatedAt: typeof data.updatedAt == 'number' ? data.updatedAt : 0
})

export const subscribeToLists = (uid: string, onChange: (lists: ShoppingList[]) => void, onError: (error: unknown) => void) =>
  onSnapshot(
    listsCollection(uid),
    (snapshot) => onChange(snapshot.docs.map((list) => toList(list.id, list.data())).sort((a, b) => a.createdAt - b.createdAt)),
    onError
  )

export const newListId = (uid: string): string => newId(uid)

export const createList = (uid: string, listId: string, name: string, people: string[]) => {
  const now = Date.now()
  return setDoc(listDocument(uid, listId), { name, people, items: {}, createdAt: now, updatedAt: now })
}

export const renameList = (uid: string, listId: string, name: string) =>
  updateDoc(listDocument(uid, listId), { name, updatedAt: Date.now() })

export const deleteList = (uid: string, list: ShoppingList) => {
  const batch = writeBatch(firestore)
  if (list.shareToken != undefined) {
    batch.delete(listShareDocument(list.shareToken))
  }
  batch.delete(listDocument(uid, list.id))
  return batch.commit()
}

export const shareList = (uid: string, list: ShoppingList) => {
  const token = doc(listSharesCollection).id
  const batch = writeBatch(firestore)
  batch.set(listShareDocument(token), { owner: uid, listId: list.id })
  batch.update(listDocument(uid, list.id), { shareToken: token, updatedAt: Date.now() })
  return batch.commit()
}

export const stopSharingList = (uid: string, list: ShoppingList) => {
  if (list.shareToken == undefined) {
    return Promise.resolve()
  }
  const batch = writeBatch(firestore)
  batch.delete(listShareDocument(list.shareToken))
  batch.update(listDocument(uid, list.id), { shareToken: deleteField(), updatedAt: Date.now() })
  return batch.commit()
}

const isPermissionDenied = (error: unknown): boolean => (error as { code?: unknown } | undefined)?.code == 'permission-denied'

export const subscribeToSharedList = (
  token: string,
  onChange: (shared: SharedShoppingList | undefined) => void,
  onError: (error: unknown) => void
): (() => void) => {
  let cancelled = false
  let unsubscribe: (() => void) | undefined
  getDoc(listShareDocument(token))
    .then((pointer) => {
      if (cancelled) {
        return
      }
      const data = pointer.data()
      if (data == undefined || typeof data.owner != 'string' || typeof data.listId != 'string') {
        onChange(undefined)
        return
      }
      const owner = data.owner
      unsubscribe = onSnapshot(
        listDocument(owner, data.listId),
        (snapshot) => {
          const list = snapshot.data()
          if (list == undefined) {
            if (!snapshot.metadata.fromCache) {
              onChange(undefined)
            }
            return
          }
          onChange({ owner, list: toList(snapshot.id, list) })
        },
        (error) => (isPermissionDenied(error) ? onChange(undefined) : onError(error))
      )
    })
    .catch((error: unknown) => (isPermissionDenied(error) ? onChange(undefined) : onError(error)))
  return () => {
    cancelled = true
    unsubscribe?.()
  }
}

export const addPerson = (uid: string, list: ShoppingList, person: string) =>
  updateDoc(listDocument(uid, list.id), { people: [...list.people, person], updatedAt: Date.now() })

export const renamePerson = (uid: string, list: ShoppingList, from: string, to: string) => {
  const itemUpdates = list.items.filter((item) => item.person == from).flatMap((item) => [itemField(item.id, 'person'), to])
  return updateDoc(
    listDocument(uid, list.id),
    'people',
    list.people.map((person) => (person == from ? to : person)),
    'updatedAt',
    Date.now(),
    ...itemUpdates
  )
}

export const removePerson = (uid: string, list: ShoppingList, person: string) => {
  const itemUpdates = list.items.filter((item) => item.person == person).flatMap((item) => [itemField(item.id), deleteField()])
  return updateDoc(
    listDocument(uid, list.id),
    'people',
    list.people.filter((entry) => entry != person),
    'updatedAt',
    Date.now(),
    ...itemUpdates
  )
}

export const addItems = (uid: string, list: ShoppingList, items: NewListItem[]) => {
  if (items.length == 0) {
    return Promise.resolve()
  }
  const itemUpdates = items.flatMap((item): unknown[] => {
    const existing = list.items.find((entry) => entry.person == item.person && isSameCard(entry, item.cardId, item.print))
    return existing == undefined
      ? [itemField(newId(uid)), toStoredItem(item)]
      : [itemField(existing.id, 'qty'), clampQuantity(existing.qty + item.qty)]
  })
  return updateDoc(listDocument(uid, list.id), 'updatedAt', Date.now(), ...itemUpdates)
}

export const setItemQuantity = (uid: string, list: ShoppingList, itemId: string, qty: number) => {
  const item = list.items.find((entry) => entry.id == itemId)
  if (item == undefined) {
    return Promise.resolve()
  }
  const nextQty = clampQuantity(qty)
  const boughtUpdate = item.boughtQty > nextQty ? boughtUpdates(itemId, nextQty) : []
  return updateDoc(listDocument(uid, list.id), itemField(itemId, 'qty'), nextQty, 'updatedAt', Date.now(), ...boughtUpdate)
}

export const setItemBoughtQuantity = (uid: string, list: ShoppingList, itemId: string, boughtQty: number) => {
  const item = list.items.find((entry) => entry.id == itemId)
  if (item == undefined) {
    return Promise.resolve()
  }
  return updateDoc(listDocument(uid, list.id), 'updatedAt', Date.now(), ...boughtUpdates(itemId, clampBought(boughtQty, item.qty)))
}

export const setCardBought = (uid: string, list: ShoppingList, cardId: string, print: string | undefined, bought: boolean) => {
  const itemUpdates = list.items
    .filter((item) => isSameCard(item, cardId, print))
    .flatMap((item) => boughtUpdates(item.id, bought ? item.qty : 0))
  if (itemUpdates.length == 0) {
    return Promise.resolve()
  }
  return updateDoc(listDocument(uid, list.id), 'updatedAt', Date.now(), ...itemUpdates)
}

export const setItemPerson = (uid: string, list: ShoppingList, itemId: string, person: string) => {
  const item = list.items.find((entry) => entry.id == itemId)
  if (item == undefined) {
    return Promise.resolve()
  }
  const other = list.items.find((entry) => entry.id != itemId && entry.person == person && isSameCard(entry, item.cardId, item.print))
  if (other != undefined) {
    const mergedQty = clampQuantity(other.qty + item.qty)
    return updateDoc(
      listDocument(uid, list.id),
      itemField(other.id, 'qty'),
      mergedQty,
      itemField(itemId),
      deleteField(),
      'updatedAt',
      Date.now(),
      ...boughtUpdates(other.id, clampBought(other.boughtQty + item.boughtQty, mergedQty))
    )
  }
  return updateDoc(listDocument(uid, list.id), itemField(itemId, 'person'), person, 'updatedAt', Date.now())
}

export const removeCard = (uid: string, list: ShoppingList, cardId: string, print: string | undefined) => {
  const itemUpdates = list.items.filter((item) => isSameCard(item, cardId, print)).flatMap((item) => [itemField(item.id), deleteField()])
  if (itemUpdates.length == 0) {
    return Promise.resolve()
  }
  return updateDoc(listDocument(uid, list.id), 'updatedAt', Date.now(), ...itemUpdates)
}

export const removeItem = (uid: string, listId: string, itemId: string) =>
  updateDoc(listDocument(uid, listId), itemField(itemId), deleteField(), 'updatedAt', Date.now())
