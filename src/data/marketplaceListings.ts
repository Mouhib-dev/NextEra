import type { StoreConfig, StoreProduct, Wilaya } from '../types/store'
import type { PublicProfile } from '../types/profile'
import { TUNISIAN_WILAYAS } from './tunisiaData'

export type MarketplaceStore = {
  config: StoreConfig
  avatar: string
  wilaya: Wilaya
}

export function buildMarketplaceStores(
  remoteStores: StoreConfig[],
  profiles: PublicProfile[],
): MarketplaceStore[] {
  const profilesById = new Map(profiles.map((profile) => [profile.id, profile]))
  return remoteStores.flatMap((config) => {
    const profile = profilesById.get(config.merchantId)
    const profileWilaya = profile?.wilaya as Wilaya | undefined
    const wilaya = profileWilaya && TUNISIAN_WILAYAS.includes(profileWilaya)
      ? profileWilaya
      : config.allowedWilayas[0]
    if (!wilaya) return []
    return [{
      config: { ...config, products: config.products.map((product: StoreProduct) => ({ ...product })) },
      avatar: profile?.avatarUrl ?? '',
      wilaya,
    }]
  })
}
