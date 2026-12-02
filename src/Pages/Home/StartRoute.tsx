import { useContext, useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { HeaderContext } from '../../Header/HeaderProvider'
import { FavoritesContext } from '../../util/ui/favorites/FavoritesProvider'
import Market from '../Market/Market'

type StartTarget = 'favorites' | 'market'

let startTarget: StartTarget | undefined

export default function StartRoute() {
  const { favorites, isLoading, error } = useContext(FavoritesContext)
  const { setBusy } = useContext(HeaderContext)

  if (startTarget == undefined && (!isLoading || error != undefined)) {
    startTarget = favorites.length > 0 ? 'favorites' : 'market'
  }
  const target = startTarget

  useEffect(() => {
    setBusy(target == undefined)
    if (target == 'favorites') {
      startTarget = 'market'
    }
  }, [setBusy, target])

  useEffect(() => () => setBusy(false), [setBusy])

  if (target == undefined) {
    return null
  }
  if (target == 'favorites') {
    return <Navigate to='/inventory' replace />
  }
  return <Market />
}
