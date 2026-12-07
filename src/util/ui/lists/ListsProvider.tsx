import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { PokemonCard } from '../../api/pokemonTGC/model/PokemonCard'
import { AuthContext } from '../../auth/AuthProvider'
import { ListsError } from '../language/strings'
import { clampQuantity, ShoppingList } from './ShoppingList'
import type { NewListItem } from './cloudLists'

interface ContextProps {
  lists: ShoppingList[]
  isLoading: boolean
  error?: ListsError
  createList: (name: string, people: string[]) => Promise<string | undefined>
  renameList: (listId: string, name: string) => void
  deleteList: (listId: string) => void
  addPerson: (listId: string, person: string) => void
  renamePerson: (listId: string, from: string, to: string) => void
  removePerson: (listId: string, person: string) => void
  addCard: (listId: string, card: PokemonCard, print: string | undefined, people: string[], qty: number) => void
  setQuantity: (listId: string, itemId: string, qty: number) => void
  setBoughtQuantity: (listId: string, itemId: string, boughtQty: number) => void
  setCardBought: (listId: string, cardId: string, print: string | undefined, bought: boolean) => void
  setPerson: (listId: string, itemId: string, person: string) => void
  removeItem: (listId: string, itemId: string) => void
  removeCard: (listId: string, cardId: string, print: string | undefined) => void
  shareList: (listId: string) => Promise<void>
  stopSharingList: (listId: string) => Promise<void>
}

export const ListsContext = createContext<ContextProps>({
  lists: [],
  isLoading: false,
  createList: async () => undefined,
  renameList: () => {},
  deleteList: () => {},
  addPerson: () => {},
  renamePerson: () => {},
  removePerson: () => {},
  addCard: () => {},
  setQuantity: () => {},
  setBoughtQuantity: () => {},
  setCardBought: () => {},
  setPerson: () => {},
  removeItem: () => {},
  removeCard: () => {},
  shareList: async () => {},
  stopSharingList: async () => {}
})

interface Props {
  children?: React.ReactNode
}

type CloudLists = typeof import('./cloudLists')

const noLists: ShoppingList[] = []

const ListsProvider: React.FC<Props> = ({ children }) => {
  const { status, user } = useContext(AuthContext)
  const uid = status == 'signedIn' ? user?.uid : undefined

  const [cloudLists, setCloudLists] = useState<ShoppingList[] | undefined>(undefined)
  const [error, setError] = useState<ListsError | undefined>(undefined)
  const cloudModule = useRef<Promise<CloudLists> | undefined>(undefined)
  const [listsUid, setListsUid] = useState(uid)
  if (listsUid != uid) {
    setListsUid(uid)
    setCloudLists(undefined)
    setError(undefined)
  }

  const loadCloud = useCallback((): Promise<CloudLists> => {
    if (cloudModule.current == undefined) {
      cloudModule.current = import('./cloudLists')
    }
    return cloudModule.current
  }, [])

  useEffect(() => {
    if (uid == undefined) {
      return
    }
    let cancelled = false
    let unsubscribe: (() => void) | undefined
    loadCloud()
      .then((module) => {
        if (cancelled) {
          return
        }
        unsubscribe = module.subscribeToLists(uid, setCloudLists, () => setError('loadFailed'))
      })
      .catch(() => setError('loadFailed'))
    return () => {
      cancelled = true
      unsubscribe?.()
    }
  }, [uid, loadCloud])

  const lists = uid == undefined ? noLists : (cloudLists ?? noLists)
  const isLoading = status == 'loading' || (uid != undefined && cloudLists == undefined && error == undefined)

  const run = useCallback(
    (action: (module: CloudLists, uid: string) => Promise<unknown>) => {
      if (uid == undefined) {
        return
      }
      loadCloud()
        .then((module) => action(module, uid))
        .catch(() => setError('saveFailed'))
    },
    [uid, loadCloud]
  )

  const runOnList = useCallback(
    (listId: string, action: (module: CloudLists, uid: string, list: ShoppingList) => Promise<unknown>) => {
      const list = lists.find((entry) => entry.id == listId)
      if (list == undefined) {
        return
      }
      run((module, owner) => action(module, owner, list))
    },
    [lists, run]
  )

  const createList = useCallback(
    async (name: string, people: string[]): Promise<string | undefined> => {
      if (uid == undefined) {
        return undefined
      }
      try {
        const module = await loadCloud()
        const listId = module.newListId(uid)
        module.createList(uid, listId, name, people).catch(() => setError('saveFailed'))
        return listId
      } catch {
        setError('saveFailed')
        return undefined
      }
    },
    [uid, loadCloud]
  )

  const renameList = useCallback((listId: string, name: string) => run((module, owner) => module.renameList(owner, listId, name)), [run])

  const deleteList = useCallback(
    (listId: string) => runOnList(listId, (module, owner, list) => module.deleteList(owner, list)),
    [runOnList]
  )

  const removeCard = useCallback(
    (listId: string, cardId: string, print: string | undefined) =>
      runOnList(listId, (module, owner, list) => module.removeCard(owner, list, cardId, print)),
    [runOnList]
  )

  const runShare = useCallback(
    async (listId: string, action: (module: CloudLists, uid: string, list: ShoppingList) => Promise<void>) => {
      const list = lists.find((entry) => entry.id == listId)
      if (uid == undefined || list == undefined) {
        return
      }
      const module = await loadCloud()
      await action(module, uid, list)
    },
    [uid, lists, loadCloud]
  )

  const shareList = useCallback((listId: string) => runShare(listId, (module, owner, list) => module.shareList(owner, list)), [runShare])

  const stopSharingList = useCallback(
    (listId: string) => runShare(listId, (module, owner, list) => module.stopSharingList(owner, list)),
    [runShare]
  )

  const addPerson = useCallback(
    (listId: string, person: string) =>
      runOnList(listId, (module, owner, list) =>
        list.people.includes(person) ? Promise.resolve() : module.addPerson(owner, list, person)
      ),
    [runOnList]
  )

  const renamePerson = useCallback(
    (listId: string, from: string, to: string) =>
      runOnList(listId, (module, owner, list) =>
        from == to || list.people.includes(to) ? Promise.resolve() : module.renamePerson(owner, list, from, to)
      ),
    [runOnList]
  )

  const removePerson = useCallback(
    (listId: string, person: string) => runOnList(listId, (module, owner, list) => module.removePerson(owner, list, person)),
    [runOnList]
  )

  const addCard = useCallback(
    (listId: string, card: PokemonCard, print: string | undefined, people: string[], qty: number) => {
      const addedAt = Date.now()
      const items = [...new Set(people)].map((person): NewListItem => {
        const item: NewListItem = {
          cardId: card.id,
          setId: card.set.id,
          qty: clampQuantity(qty),
          person,
          boughtQty: 0,
          addedAt
        }
        if (print != undefined) {
          item.print = print
        }
        return item
      })
      runOnList(listId, (module, owner, list) => module.addItems(owner, list, items))
    },
    [runOnList]
  )

  const setQuantity = useCallback(
    (listId: string, itemId: string, qty: number) =>
      runOnList(listId, (module, owner, list) => module.setItemQuantity(owner, list, itemId, qty)),
    [runOnList]
  )

  const setBoughtQuantity = useCallback(
    (listId: string, itemId: string, boughtQty: number) =>
      runOnList(listId, (module, owner, list) => module.setItemBoughtQuantity(owner, list, itemId, boughtQty)),
    [runOnList]
  )

  const setCardBought = useCallback(
    (listId: string, cardId: string, print: string | undefined, bought: boolean) =>
      runOnList(listId, (module, owner, list) => module.setCardBought(owner, list, cardId, print, bought)),
    [runOnList]
  )

  const setPerson = useCallback(
    (listId: string, itemId: string, person: string) =>
      runOnList(listId, (module, owner, list) => module.setItemPerson(owner, list, itemId, person)),
    [runOnList]
  )

  const removeItem = useCallback(
    (listId: string, itemId: string) => run((module, owner) => module.removeItem(owner, listId, itemId)),
    [run]
  )

  const contextValue = useMemo(
    () => ({
      lists,
      isLoading,
      error,
      createList,
      renameList,
      deleteList,
      addPerson,
      renamePerson,
      removePerson,
      addCard,
      setQuantity,
      setBoughtQuantity,
      setCardBought,
      setPerson,
      removeItem,
      removeCard,
      shareList,
      stopSharingList
    }),
    [
      lists,
      isLoading,
      error,
      createList,
      renameList,
      deleteList,
      addPerson,
      renamePerson,
      removePerson,
      addCard,
      setQuantity,
      setBoughtQuantity,
      setCardBought,
      setPerson,
      removeItem,
      removeCard,
      shareList,
      stopSharingList
    ]
  )

  return <ListsContext.Provider value={contextValue}>{children}</ListsContext.Provider>
}

export default ListsProvider
