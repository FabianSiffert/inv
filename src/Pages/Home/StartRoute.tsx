import { useContext, useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import CardsLoader from '../../Components/CardsLoader/CardsLoader'
import { FavoritesContext } from '../../util/ui/favorites/FavoritesProvider'
import Market from '../Market/Market'

type StartTarget = 'favorites' | 'market'

let startTarget: StartTarget | undefined

export default function StartRoute() {
  const { favorites, isLoading, error } = useContext(FavoritesContext)

  if (startTarget == undefined && (!isLoading || error != undefined)) {
    startTarget = favorites.length > 0 ? 'favorites' : 'market'
  }
  const target = startTarget

  useEffect(() => {
    if (target == 'favorites') {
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
