import { TUNISIAN_WILAYAS, type Wilaya } from '../data/tunisiaData'

export { TUNISIAN_WILAYAS }
export type { Wilaya }

export interface StoreConfig {
  id: string
  merchantId: string
  storeName: string
  products: StoreProduct[]
  announcementText?: string
  deliveryPrice: number
  deliveryScope: 'ALL_24' | 'CUSTOM'
  allowedWilayas: Wilaya[]
}

export interface StoreProduct {
  id: string
  storeId: string
  title: string
  media: { id: string; type: 'image' | 'video'; url: string }[]
  price: number
  originalPrice?: number
  stock: number
  hasSizes: boolean
  hasColors: boolean
  sizes?: string[]
  colors?: { name: string; hex: string }[]
  description: string
  createdAt: string
}

export interface CodOrder {
  id: string
  productId: string
  productTitle?: string
  merchantId: string
  customerName: string
  customerPhone: string
  wilaya: Wilaya
  address: string
  selectedSize?: string
  selectedColor?: string
  quantity: number
  deliveryFee: number
  totalPrice: number
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled'
}

export const sanitizeStoreText = (value: string) =>
  Array.from(value)
    .filter((character) => {
      const code = character.charCodeAt(0)
      return !((code < 32 && code !== 9 && code !== 10 && code !== 13) || code === 127)
    })
    .join('')
