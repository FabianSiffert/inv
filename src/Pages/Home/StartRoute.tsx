import { useContext, useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import CardsLoader from '../../Components/CardsLoader/CardsLoader'
import { FavoritesContext } from '../../util/ui/favorites/FavoritesProvider'
import Market from '../Market/Market'

type StartTarget = 'favorites' | 'market'

let startTarget: StartTarget | undefined

export default function StartRoute() {
  const { favorites, isLoading, error } = useContext(FavoritesContext)

  const isReady = !isLoading || error != undefined
  const target = startTarget ?? (isReady ? (favorites.length > 0 ? 'favorites' : 'market') : undefined)

  useEffect(() => {
    if (target != undefined) {
      startTarget = 'market'
    }
  }, [target])

  if (target == undefined) {
    return <CardsLoader />
  }
  if (target == 'favorites') {
    return <Navigate to='/inventory' replace />
  }
  return <Market />
}
