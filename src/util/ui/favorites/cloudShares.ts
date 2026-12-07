import { collection, deleteDoc, doc, limit, onSnapshot, query, setDoc, updateDoc, where } from 'firebase/firestore'
import { firestore } from '../../firebase/app'
import { toFavorites, toStoredFavorites } from './cloudFavorites'
import { Favorite } from './Favorite'

export interface OwnShare {
  token: string
  name: string
  favorites: Favorite[]
}

const shares = collection(firestore, 'shares')

const shareDocument = (token: string) => doc(shares, token)

export const subscribeToOwnShare = (uid: string, onChange: (share: OwnShare | undefined) => void, onError: (error: unknown) => void) =>
  onSnapshot(
    query(shares, where('owner', '==', uid), limit(1)),
    (snapshot) => {
      const found = snapshot.docs[0]
      if (found == undefined) {
        onChange(undefined)
        return
      }
      const data = found.data()
      onChange({
        token: found.id,
        name: typeof data.name == 'string' ? data.name : '',
        favorites: toFavorites(data.favorites as Record<string, unknown> | undefined)
      })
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
