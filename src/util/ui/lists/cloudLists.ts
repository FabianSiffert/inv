import { collection, deleteDoc, deleteField, doc, DocumentData, FieldPath, onSnapshot, setDoc, updateDoc } from 'firebase/firestore'
import { firestore } from '../../firebase/app'
import { clampQuantity, isSameCard, ListItem, ShoppingList } from './ShoppingList'

interface StoredItem {
  cardId: string
  setId: string
  print?: string
  qty: number
  person: string
  bought: boolean
  addedAt: number
}

export type NewListItem = Omit<ListItem, 'id'>

const listsCollection = (uid: string) => collection(firestore, 'users', uid, 'lists')

const listDocument = (uid: string, listId: string) => doc(firestore, 'users', uid, 'lists', listId)

const newId = (uid: string): string => doc(listsCollection(uid)).id

const itemField = (itemId: string, field?: keyof StoredItem): FieldPath =>
  field == undefined ? new FieldPath('items', itemId) : new FieldPath('items', itemId, field)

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
  const item: ListItem = {
    id,
    cardId: stored.cardId,
    setId: stored.setId,
    qty: clampQuantity(stored.qty),
    person: stored.person,
    bought: stored.bought == true,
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
    bought: item.bought,
    addedAt: item.addedAt
  }
  if (item.print != undefined) {
    stored.print = item.print
  }
  return stored
}

const toList = (id: string, data: DocumentData): ShoppingList => ({
  id,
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

export const deleteList = (uid: string, listId: string) => deleteDoc(listDocument(uid, listId))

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

export const setItemQuantity = (uid: string, listId: string, itemId: string, qty: number) =>
  updateDoc(listDocument(uid, listId), itemField(itemId, 'qty'), clampQuantity(qty), 'updatedAt', Date.now())

export const setItemBought = (uid: string, listId: string, itemId: string, bought: boolean) =>
  updateDoc(listDocument(uid, listId), itemField(itemId, 'bought'), bought, 'updatedAt', Date.now())

export const setItemPerson = (uid: string, list: ShoppingList, itemId: string, person: string) => {
  const item = list.items.find((entry) => entry.id == itemId)
  if (item == undefined) {
    return Promise.resolve()
  }
  const other = list.items.find((entry) => entry.id != itemId && entry.person == person && isSameCard(entry, item.cardId, item.print))
  if (other != undefined) {
    return updateDoc(
      listDocument(uid, list.id),
      itemField(other.id, 'qty'),
      clampQuantity(other.qty + item.qty),
      itemField(itemId),
      deleteField(),
      'updatedAt',
      Date.now()
    )
  }
  return updateDoc(listDocument(uid, list.id), itemField(itemId, 'person'), person, 'updatedAt', Date.now())
}

export const removeItem = (uid: string, listId: string, itemId: string) =>
  updateDoc(listDocument(uid, listId), itemField(itemId), deleteField(), 'updatedAt', Date.now())
