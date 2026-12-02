import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react'

export type TileSize = 'small' | 'medium' | 'large'

const tileSizes: TileSize[] = ['small', 'medium', 'large']

const tileSizeStorageKey = 'inv-tile-size'

interface ContextProps {
  tileSize: TileSize
  cycleTileSize: () => void
}

export const TileSizeContext = createContext<ContextProps>({
  tileSize: 'medium',
  cycleTileSize: () => {}
})

interface Props {
  children?: React.ReactNode
}

export const nextTileSize = (size: TileSize): TileSize => tileSizes[(tileSizes.indexOf(size) + 1) % tileSizes.length]

const isTileSize = (value: unknown): value is TileSize => tileSizes.some((size) => size == value)

const readStoredTileSize = (): TileSize => {
  try {
    const stored = window.localStorage.getItem(tileSizeStorageKey)
    return isTileSize(stored) ? stored : 'medium'
  } catch {
    return 'medium'
  }
}

const writeStoredTileSize = (size: TileSize) => {
  try {
    window.localStorage.setItem(tileSizeStorageKey, size)
  } catch {
    return
  }
}

const TileSizeProvider: React.FC<Props> = ({ children }) => {
  const [tileSize, setTileSize] = useState(readStoredTileSize)

  useEffect(() => {
    document.documentElement.setAttribute('data-tile-size', tileSize)
  }, [tileSize])

  const cycleTileSize = useCallback(() => {
    const next = nextTileSize(tileSize)
    setTileSize(next)
    writeStoredTileSize(next)
  }, [tileSize])

  const contextValue = useMemo(() => ({ tileSize, cycleTileSize }), [tileSize, cycleTileSize])

  return <TileSizeContext.Provider value={contextValue}>{children}</TileSizeContext.Provider>
}

export default TileSizeProvider
