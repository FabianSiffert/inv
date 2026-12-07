import * as React from 'react'
import * as ReactDOM from 'react-dom/client'
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import { Query, QueryClient } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { del, get, set } from 'idb-keyval'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './index.scss'
import ErrorPage from './Pages/404/404'
import Artists from './Pages/Artists/Artists'
import Home from './Pages/Home/Home'
import StartRoute from './Pages/Home/StartRoute'
import Inventory from './Pages/Inventory/Inventory'
import ListDetail from './Pages/Lists/ListDetail'
import Lists from './Pages/Lists/Lists'
import SharedList from './Pages/Lists/SharedList'
import Market from './Pages/Market/Market'
import Pokemon from './Pages/Pokemon/Pokemon'
import Search from './Pages/Search/Search'
import Shared from './Pages/Shared/Shared'
import { SetsSnapshot } from './util/api/pokemonTGC/querys'
import { isNotFoundError } from './util/api/pokemonTGC/querys'
import { isFavoriteSetId } from './util/ui/favorites/favoriteSets'
import AdminProvider from './util/admin/AdminProvider'
import AuthProvider from './util/auth/AuthProvider'
import FavoritesProvider from './util/ui/favorites/FavoritesProvider'
import ShareProvider from './util/ui/favorites/ShareProvider'
import LanguageProvider from './util/ui/language/LanguageProvider'
import ListsProvider from './util/ui/lists/ListsProvider'
import SearchProvider from './util/ui/search/SearchProvider'
import ThemeProvider from './util/ui/theme/ThemeProvider'
import TileSizeProvider from './util/ui/tileSize/TileSizeProvider'

const cacheMaxAge = 1000 * 60 * 60 * 24 * 7
const persistedCardListLimit = 8
const persistedFavoriteSetLimit = 24
const queryCacheStorageKey = 'inv-query-cache'
const legacyQueryCacheStorageKey = 'REACT_QUERY_OFFLINE_CACHE'

const router = createBrowserRouter(
  [
    {
      path: '/',
      element: <Home />,
      errorElement: <ErrorPage />,
      children: [
        {
          element: <StartRoute />,
          index: true
        },
        {
          path: 'inventory',
          element: <Inventory />
        },
        {
          path: 'lists',
          element: <Lists />
        },
        {
          path: 'lists/:id',
          element: <ListDetail />
        },
        {
          path: 'market',
          element: <Market />
        },
        {
          path: 'pokemon/:pokedexNumber?',
          element: <Pokemon />
        },
        {
          path: 'artists/:slug?',
          element: <Artists />
        },
        {
          path: 'search',
          element: <Search />
        },
        {
          path: 'shared/:token',
          element: <Shared />
        },
        {
          path: 'shared/list/:token',
          element: <SharedList />
        }
      ]
    }
  ],
  { basename: import.meta.env.BASE_URL }
)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 60 * 24,
      gcTime: cacheMaxAge,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      refetchOnReconnect: false,
      retry: (failureCount: number, error: unknown) => !isNotFoundError(error) && failureCount < 4,
      retryDelay: (attempt: number) => Math.min(1000 * 2 ** attempt, 8000)
    }
  }
})

const isCardListQuery = (queryKey: unknown): boolean => Array.isArray(queryKey) && queryKey[0] == 'cards'

const isSearchIndexQuery = (queryKey: unknown): boolean => Array.isArray(queryKey) && queryKey[0] == 'search'

const isFavoriteSetQuery = (query: Query): boolean => {
  const key = query.queryKey
  if (!Array.isArray(key) || key[0] != 'cards' || key[1] != 'set') {
    return false
  }
  const snapshot = queryClient.getQueryData<SetsSnapshot>(['sets', 'snapshot'])
  const setId = snapshot?.sets.find((set) => set.name == key[2])?.id
  return setId != undefined && isFavoriteSetId(setId)
}

const persistOptions = {
  persister: createAsyncStoragePersister({
    storage: { getItem: (key: string) => get<string>(key), setItem: set, removeItem: del },
    key: queryCacheStorageKey,
    throttleTime: 2000
  }),
  maxAge: cacheMaxAge,
  // Bump when the shape of persisted data changes.
  buster: 'server-snapshot-6',
  dehydrateOptions: {
    shouldDehydrateQuery: (query: Query) => {
      if (query.state.data == undefined || query.state.status != 'success' || isSearchIndexQuery(query.queryKey)) {
        return false
      }
      if (!isCardListQuery(query.queryKey)) {
        return true
      }
      const cardListQueries = queryClient
        .getQueryCache()
        .getAll()
        .filter((cached) => isCardListQuery(cached.queryKey) && cached.state.data != undefined)
        .sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt)
      const recentQueries = cardListQueries.slice(0, persistedCardListLimit)
      const favoriteSetQueries = cardListQueries.filter(isFavoriteSetQuery).slice(0, persistedFavoriteSetLimit)

      return [...recentQueries, ...favoriteSetQueries].some((cached) => cached.queryHash == query.queryHash)
    }
  }
}

const removeLegacyQueryCache = () => {
  try {
    window.localStorage.removeItem(legacyQueryCacheStorageKey)
  } catch {
    return
  }
}

removeLegacyQueryCache()

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement)

root.render(
  <React.StrictMode>
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={persistOptions}
      onSuccess={() => queryClient.invalidateQueries({ queryKey: ['sets', 'snapshot'] })}
    >
      <ThemeProvider>
        <TileSizeProvider>
          <LanguageProvider>
            <SearchProvider>
              <AuthProvider>
                <AdminProvider>
                  <FavoritesProvider>
                    <ShareProvider>
                      <ListsProvider>
                        <RouterProvider router={router} />
                      </ListsProvider>
                    </ShareProvider>
                  </FavoritesProvider>
                </AdminProvider>
              </AuthProvider>
            </SearchProvider>
          </LanguageProvider>
        </TileSizeProvider>
      </ThemeProvider>
    </PersistQueryClientProvider>
  </React.StrictMode>
)
