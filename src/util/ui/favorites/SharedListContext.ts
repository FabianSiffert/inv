import { createContext } from 'react'
import { Urgency } from './Favorite'

export interface SharedList {
  ownerName: string
  urgencyOf: (cardId: string, print?: string) => Urgency
}

export const SharedListContext = createContext<SharedList | undefined>(undefined)
