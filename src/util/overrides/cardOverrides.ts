import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { PokemonCard } from '../api/pokemonTGC/model/PokemonCard'

export interface CardOverrides {
  images: Record<string, string>
}

interface FirestoreStringValue {
  stringValue?: string
}

interface FirestoreDocument {
  fields?: {
    images?: {
      mapValue?: {
        fields?: Record<string, FirestoreStringValue>
      }
    }
  }
}

export const cardOverridesQueryKey = ['config', 'cardOverrides']

const documentUrl = `https://firestore.googleapis.com/v1/projects/${import.meta.env.VITE_FIREBASE_PROJECT_ID}/databases/(default)/documents/config/cardOverrides?key=${import.meta.env.VITE_FIREBASE_API_KEY}`

const emptyOverrides: CardOverrides = { images: {} }

const fetchCardOverrides = async (signal?: AbortSignal): Promise<CardOverrides> => {
  const response = await fetch(documentUrl, { signal })
  if (response.status == 404) {
    return emptyOverrides
  }
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText} for card overrides`)
  }
  const document = (await response.json()) as FirestoreDocument
  const fields = document.fields?.images?.mapValue?.fields ?? {}
  return {
    images: Object.fromEntries(
      Object.entries(fields).flatMap(([cardId, value]) => (typeof value.stringValue == 'string' ? [[cardId, value.stringValue]] : []))
    )
  }
}

export const useCardOverrides = () =>
  useQuery({
    queryKey: cardOverridesQueryKey,
    queryFn: ({ signal }) => fetchCardOverrides(signal),
    staleTime: 1000 * 60 * 5
  })

export const storedOverridePrefix = 'local:'

export interface LocalOverrides {
  images: Record<string, { fileName: string; urlHash?: string }>
  originalAvailable: string[]
}

const emptyLocalOverrides: LocalOverrides = { images: {}, originalAvailable: [] }

const fetchLocalOverrides = async (signal?: AbortSignal): Promise<LocalOverrides> => {
  const response = await fetch('/data/overrides.json', { signal })
  if (response.status == 404) {
    return emptyLocalOverrides
  }
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText} for local overrides`)
  }
  return { ...emptyLocalOverrides, ...((await response.json()) as Partial<LocalOverrides>) }
}

export const useLocalOverrides = () =>
  useQuery({
    queryKey: ['overrides', 'local'],
    queryFn: ({ signal }) => fetchLocalOverrides(signal),
    staleTime: 1000 * 60 * 5
  })

export const urlHashOf = async (url: string): Promise<string> => {
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(url))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 10)
}

const useUrlHash = (url?: string) =>
  useQuery({
    queryKey: ['urlHash', url],
    queryFn: () => urlHashOf(url as string),
    enabled: url != undefined,
    staleTime: Infinity
  }).data

const localImagePath = (fileName: string) => `/data/images/overrides/${fileName}`

export interface ImageOverride {
  source: string
  isStored: boolean
  pendingUrl?: string
}

export const useImageOverride = (cardId: string): ImageOverride | undefined => {
  const value = useCardOverrides().data?.images[cardId]
  const local = useLocalOverrides().data?.images[cardId]
  const pendingUrl = value != undefined && !value.startsWith(storedOverridePrefix) ? value : undefined
  const urlHash = useUrlHash(pendingUrl)
  if (value == undefined) {
    return undefined
  }
  if (pendingUrl == undefined) {
    return { source: localImagePath(value.slice(storedOverridePrefix.length)), isStored: true }
  }
  if (local?.urlHash != undefined && local.urlHash == urlHash) {
    return { source: localImagePath(local.fileName), isStored: true, pendingUrl }
  }
  return { source: pendingUrl, isStored: false, pendingUrl }
}

const imageLoads = (url: string) =>
  new Promise<boolean>((resolve) => {
    const image = new Image()
    image.onload = () => resolve(image.naturalWidth > 0)
    image.onerror = () => resolve(false)
    image.src = url
  })

export const useOriginalImageAvailable = (card: PokemonCard): boolean => {
  const hasOverride = useCardOverrides().data?.images[card.id] != undefined
  const isListed = useLocalOverrides().data?.originalAvailable.includes(card.id) ?? false
  const original = card.images.large ?? card.images.small
  const isLoadable = useQuery({
    queryKey: ['imageLoads', original],
    queryFn: () => imageLoads(original as string),
    enabled: hasOverride && original != undefined,
    staleTime: 1000 * 60 * 5
  }).data
  return hasOverride && (isLoadable ?? isListed)
}

export interface ImageSourceToggle {
  isShowingApiImage: boolean
  toggle: () => void
}

export const useCardImageSources = (card: PokemonCard) => {
  const override = useImageOverride(card.id)?.source
  const [apiImageCardId, setApiImageCardId] = useState<string | undefined>(undefined)
  const isShowingApiImage = override != undefined && apiImageCardId == card.id
  const imageToggle: ImageSourceToggle | undefined =
    override == undefined ? undefined : { isShowingApiImage, toggle: () => setApiImageCardId(isShowingApiImage ? undefined : card.id) }
  return {
    sources: [isShowingApiImage ? undefined : override, card.images.large, card.images.small],
    imageToggle
  }
}

export const isValidImageUrl = (value: string): boolean => {
  try {
    return new URL(value).protocol == 'https:'
  } catch {
    return false
  }
}
