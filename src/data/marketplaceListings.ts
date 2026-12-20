import { currentFeedUser, type PostItem } from './feedMockData'
import { mockStoreConfig } from './storeMockData'
import type { StoreConfig, StoreProduct, Wilaya } from '../types/store'

export type MarketplaceStore = {
  config: StoreConfig
  avatar: string
  wilaya: Wilaya
}

const storeWilayas: Record<string, Wilaya> = {
  yasmine: 'Tunis',
  soumaya: 'Sousse',
  nour: 'Nabeul',
}

const swatches = ['#D6C6A8', '#3B82F6', '#C76D4E', '#74845B', '#D4AF37']

export function buildMarketplaceStores(
  posts: PostItem[],
  marketplaceProducts: StoreProduct[],
  remoteStores: StoreConfig[] = [],
): MarketplaceStore[] {
  const storeGroups = new Map<string, {
    merchantId: string
    storeId: string
    storeName: string
    avatar: string
    wilaya: Wilaya
    products: StoreProduct[]
    config?: StoreConfig
  }>()

  storeGroups.set(mockStoreConfig.merchantId, {
    merchantId: mockStoreConfig.merchantId,
    storeId: mockStoreConfig.id,
    storeName: mockStoreConfig.storeName,
    avatar: currentFeedUser.avatar,
    wilaya: 'Tunis',
    products: marketplaceProducts.map((item) => ({ ...item })),
  })

  posts.forEach((post) => {
    const item = post.taggedProduct
    if (!item) return

    const storeId = post.author.id === mockStoreConfig.merchantId
      ? mockStoreConfig.id
      : `feed-store-${post.author.id}`
    let group = storeGroups.get(post.author.id)
    if (!group) {
      group = {
        merchantId: post.author.id,
        storeId,
        storeName: post.author.name,
        avatar: post.author.avatar,
        wilaya: storeWilayas[post.author.id] ?? 'Tunis',
        products: [],
      }
      storeGroups.set(post.author.id, group)
    }

    group.products.push({
      id: item.id,
      storeId: group.storeId,
      title: item.title,
      media: item.images.map((url, index) => ({
        id: `${item.id}-image-${index}`,
        type: 'image',
        url,
      })),
      price: item.priceTND,
      stock: item.stockStatus === 'out-of-stock' ? 0 : item.stockStatus === 'low-stock' ? 4 : 20,
      hasSizes: item.hasSizes ?? Boolean(item.sizes?.length),
      hasColors: item.hasColors ?? Boolean(item.colors?.length),
      sizes: item.sizes,
      colors: item.colors?.map((name, index) => ({
        name,
        hex: swatches[index % swatches.length],
      })),
      description: item.description,
      createdAt: '2026-01-01T00:00:00.000Z',
    })
  })

  remoteStores.forEach((config) => {
    const existing = storeGroups.get(config.merchantId)
    const wilaya = config.allowedWilayas[0] ?? existing?.wilaya ?? 'Tunis'
    storeGroups.set(config.merchantId, {
      merchantId: config.merchantId,
      storeId: config.id,
      storeName: config.storeName,
      avatar: existing?.avatar ?? currentFeedUser.avatar,
      wilaya,
      products: [
        ...(existing?.products.filter((item) =>
          !config.products.some((remoteProduct) => remoteProduct.id === item.id),
        ) ?? []),
        ...config.products,
      ],
      config,
    })
  })

  return [...storeGroups.values()].map((group) => ({
    config: {
      ...(group.config ?? {
        ...mockStoreConfig,
        id: group.storeId,
        merchantId: group.merchantId,
        storeName: group.storeName,
        deliveryScope: group.merchantId === mockStoreConfig.merchantId ? 'ALL_24' : 'CUSTOM',
        allowedWilayas: group.merchantId === mockStoreConfig.merchantId
          ? [...mockStoreConfig.allowedWilayas]
          : [group.wilaya],
      }),
      products: group.products,
    },
    avatar: group.avatar,
    wilaya: group.wilaya,
  }))
}
