import { collection, deleteDoc, doc, DocumentData, limit, onSnapshot, query, setDoc, updateDoc, where } from 'firebase/firestore'
import { firestore } from '../../firebase/app'
import { toFavorites, toStoredFavorites } from './cloudFavorites'
import { Favorite } from './Favorite'

export interface SharedFavorites {
  owner: string
  name: string
  favorites: Favorite[]
}

export interface OwnShare extends SharedFavorites {
  token: string
}

const shares = collection(firestore, 'shares')

const shareDocument = (token: string) => doc(shares, token)

const toSharedFavorites = (data: DocumentData): SharedFavorites => ({
  owner: typeof data.owner == 'string' ? data.owner : '',
  name: typeof data.name == 'string' ? data.name : '',
  favorites: toFavorites(data.favorites as Record<string, unknown> | undefined)
})

export const subscribeToOwnShare = (uid: string, onChange: (share: OwnShare | undefined) => void, onError: (error: unknown) => void) =>
  onSnapshot(
    query(shares, where('owner', '==', uid), limit(1)),
    (snapshot) => {
      const found = snapshot.docs[0]
      if (found == undefined) {
        onChange(undefined)
        return
      }
      onChange({ token: found.id, ...toSharedFavorites(found.data()) })
    },
    onError
  )

export const subscribeToShare = (
  token: string,
  onChange: (share: SharedFavorites | undefined) => void,
  onError: (error: unknown) => void
) =>
  onSnapshot(
    shareDocument(token),
    (snapshot) => {
      const data = snapshot.data()
      if (data == undefined) {
        if (!snapshot.metadata.fromCache) {
          onChange(undefined)
        }
        return
      }
      onChange(toSharedFavorites(data))
    },
    onError
  )

export const createShare = async (uid: string, name: string, favorites: Favorite[]): Promise<string> => {
  const reference = doc(shares)
  await setDoc(reference, { owner: uid, name, favorites: toStoredFavorites(favorites), updatedAt: Date.now() })
  return reference.id
}

export const syncShare = (token: string, favorites: Favorite[]) =>
  updateDoc(shareDocument(token), { favorites: toStoredFavorites(favorites), updatedAt: Date.now() })

export const renameShare = (token: string, name: string) => updateDoc(shareDocument(token), { name, updatedAt: Date.now() })

export const deleteShare = (token: string) => deleteDoc(shareDocument(token))
