export const listNameMaxLength = 40
export const personNameMaxLength = 24
export const maxPeople = 10
export const maxListItems = 500
export const maxQuantity = 99

export interface ListItem {
  id: string
  cardId: string
  setId: string
  print?: string
  qty: number
  person: string
  bought: boolean
  addedAt: number
}

export interface ShoppingList {
  id: string
  name: string
  people: string[]
  items: ListItem[]
  createdAt: number
  updatedAt: number
  shareToken?: string
}

export interface SharedShoppingList {
  owner: string
  list: ShoppingList
}

export const clampQuantity = (qty: number): number => Math.min(maxQuantity, Math.max(1, Math.round(qty)))

export const isSameCard = (item: Pick<ListItem, 'cardId' | 'print'>, cardId: string, print?: string): boolean =>
  item.cardId == cardId && item.print == print
