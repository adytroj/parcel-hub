export interface Store {
  id: string
  name: string
  area: string
}

export const defaultStores: Store[] = [
  { id: 'store_grombalia_center', name: 'Store - Grombalia Center', area: 'Center' },
  { id: 'store_post_office', name: 'Store - Near Post Office', area: 'Post Office' },
  { id: 'store_new_hotel', name: 'Store - Fondouk Jedid', area: 'Fondouk Jedid' },
]
