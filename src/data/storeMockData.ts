import {
  TUNISIAN_WILAYAS,
  type StoreConfig,
  type StoreProduct,
} from '../types/store'

const mockStoreId = 'store-yasmine-style'

export const mockStoreProduct: StoreProduct = {
  id: 'product-tunis-sneaker',
  storeId: mockStoreId,
  title: 'The Medina Everyday Sneaker',
  media: [
    {
      id: 'sneaker-image-1',
      type: 'image',
      url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=85',
    },
    {
      id: 'sneaker-image-2',
      type: 'image',
      url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80&sat=-35',
    },
    {
      id: 'sneaker-image-3',
      type: 'image',
      url: 'https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?auto=format&fit=crop&w=900&q=80',
    },
  ],
  price: 89.9,
  originalPrice: 129.9,
  stock: 12,
  hasSizes: true,
  hasColors: true,
  sizes: ['36', '37', '38', '39', '40', '41', '42'],
  colors: [
    { name: 'Carthage Red', hex: '#c83b3b' },
    { name: 'Olive', hex: '#74845b' },
    { name: 'Sand', hex: '#d8c6a5' },
  ],
  description:
    'Inspired by the colours of Tunis, made for long days on the move. Soft breathable lining, cushioned sole, and an easy everyday fit. Handmade with care in Tunisia.',
  createdAt: '2026-12-01T10:00:00.000Z',
}

export const mockStoreConfig: StoreConfig = {
  id: mockStoreId,
  merchantId: 'yasmine',
  storeName: 'Yasmine Studio',
  products: [mockStoreProduct],
  announcementText: 'Free delivery on orders over 150 DT — this week only',
  deliveryPrice: 7,
  deliveryScope: 'ALL_24',
  allowedWilayas: [...TUNISIAN_WILAYAS],
}
