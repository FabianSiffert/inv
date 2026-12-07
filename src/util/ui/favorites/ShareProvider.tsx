import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { AuthContext } from '../../auth/AuthProvider'
import { ShareError } from '../language/strings'
import { Favorite, favoriteKey } from './Favorite'
import { FavoritesContext } from './FavoritesProvider'

export const shareNameMaxLength = 40

interface Share {
  token: string
  name: string
}

interface ContextProps {
  share?: Share
  isLoading: boolean
  error?: ShareError
  startSharing: (name: string) => Promise<void>
  renameShare: (name: string) => Promise<void>
  stopSharing: () => Promise<void>
}

export const ShareContext = createContext<ContextProps>({
  isLoading: false,
  startSharing: async () => {},
  renameShare: async () => {},
  stopSharing: async () => {}
})

interface Props {
  children?: React.ReactNode
}

type CloudShares = typeof import('./cloudShares')
type OwnShare = import('./cloudShares').OwnShare

const favoritesSignature = (favorites: Favorite[]): string =>
  favorites
    .map((favorite) => `${favoriteKey(favorite)}|${favorite.setId}|${favorite.addedAt}|${favorite.urgency ?? ''}`)
    .sort()
    .join('\n')

const ShareProvider: React.FC<Props> = ({ children }) => {
  const { status, user } = useContext(AuthContext)
  const uid = status == 'signedIn' ? user?.uid : undefined
  const { favorites, source, isLoading: isLoadingFavorites } = useContext(FavoritesContext)

  const [ownShare, setOwnShare] = useState<OwnShare | null | undefined>(undefined)
  const [error, setError] = useState<ShareError | undefined>(undefined)
  const cloudModule = useRef<Promise<CloudShares> | undefined>(undefined)
  const [shareUid, setShareUid] = useState(uid)
  if (shareUid != uid) {
    setShareUid(uid)
    setOwnShare(undefined)
    setError(undefined)
  }

  const loadCloud = useCallback((): Promise<CloudShares> => {
    if (cloudModule.current == undefined) {
      cloudModule.current = import('./cloudShares')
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
        unsubscribe = module.subscribeToOwnShare(
          uid,
          (found) => setOwnShare(found ?? null),
          () => setError('loadFailed')
        )
      })
      .catch(() => setError('loadFailed'))
    return () => {
      cancelled = true
      unsubscribe?.()
    }
  }, [uid, loadCloud])

  useEffect(() => {
    if (ownShare == undefined || source != 'cloud' || isLoadingFavorites) {
      return
    }
    if (favoritesSignature(favorites) == favoritesSignature(ownShare.favorites)) {
      return
    }
    const token = ownShare.token
    loadCloud()
      .then((module) => module.syncShare(token, favorites))
      .catch(() => setError('saveFailed'))
  }, [ownShare, favorites, source, isLoadingFavorites, loadCloud])

  const startSharing = useCallback(
    async (name: string) => {
      if (uid == undefined || source != 'cloud' || isLoadingFavorites) {
        return
      }
      setError(undefined)
      const module = await loadCloud()
      await module.createShare(uid, name, favorites)
    },
    [uid, source, isLoadingFavorites, favorites, loadCloud]
  )

  const renameShare = useCallback(
    async (name: string) => {
      if (ownShare == undefined) {
        return
      }
      setError(undefined)
      const module = await loadCloud()
      await module.renameShare(ownShare.token, name)
    },
    [ownShare, loadCloud]
  )

  const stopSharing = useCallback(async () => {
    if (ownShare == undefined) {
      return
    }
    setError(undefined)
    const module = await loadCloud()
    await module.deleteShare(ownShare.token)
  }, [ownShare, loadCloud])

  const share = useMemo<Share | undefined>(
    () => (ownShare == undefined ? undefined : { token: ownShare.token, name: ownShare.name }),
    [ownShare]
  )
  const isLoading = uid != undefined && ownShare === undefined && error == undefined

  const contextValue = useMemo(
    () => ({ share, isLoading, error, startSharing, renameShare, stopSharing }),
    [share, isLoading, error, startSharing, renameShare, stopSharing]
  )

  return <ShareContext.Provider value={contextValue}>{children}</ShareContext.Provider>
}

export default ShareProvider
