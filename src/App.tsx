import { useEffect, useMemo, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import BoostModal from './components/BoostModal'
import ProductStorefrontView from './components/store/ProductStorefrontView'
import UnifiedChatView, {
  type ChatContact,
  type ChatThread,
} from './components/UnifiedChatView'
import HomePage from './pages/HomePage'
import AuthPage from './pages/AuthPage'
import ProfilePage from './pages/ProfilePage'
import type { Locale } from './pages/authContent'
import type { PostItem, TaggedProduct } from './data/feedMockData'
import { sanitizeUserInput } from './utils/sanitizeUserInput'
import { buildMarketplaceStores, type MarketplaceStore } from './data/marketplaceListings'
import { TUNISIAN_WILAYAS, WILAYA_LABELS } from './data/tunisiaData'
import { getProfileCopy } from './pages/profileContent'
import {
  BadgeCheck,
  Bell,
  Compass,
  Home,
  MessageCircle,
  Moon,
  Plus,
  PlusCircle,
  Play,
  Search,
  Settings,
  Sun,
  Store,
  UserRound,
  X,
} from 'lucide-react'
import { useBodyScrollLock } from './hooks/useBodyScrollLock'
import type { CodOrder, StoreConfig, StoreProduct } from './types/store'
import type { SubscriptionHistoryEntry, VerifiedSubscription } from './types/account'
import { recordDiagnostic, setDiagnosticPageName, startHealthMonitor } from './utils/healthMonitor'
import type { BetaUser, ModerationReport } from './components/admin/SuperAdminDashboard'
import { isSuperAdminEmail, supabase } from './lib/supabase'
import type { PublicProfile } from './types/profile'
import type { CreatePostDraft } from './types/feed'

const startOfLocalDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate())

const isSubscriptionExpired = (endDate: string, today = new Date()) => {
  const parsedEndDate = new Date(endDate)
  return Number.isNaN(parsedEndDate.getTime()) ||
    startOfLocalDay(today).getTime() >= startOfLocalDay(parsedEndDate).getTime()
}

const createSubscriptionPeriod = (startDate = new Date()) => {
  const normalizedStartDate = startOfLocalDay(startDate)
  const endDate = new Date(normalizedStartDate)
  endDate.setDate(endDate.getDate() + 30)
  return {
    startDate: normalizedStartDate.toISOString(),
    endDate: endDate.toISOString(),
    status: 'active' as const,
  }
}

type DatabaseRow = Record<string, unknown>

const rowString = (row: DatabaseRow, key: string, fallback = '') =>
  typeof row[key] === 'string' ? row[key] as string : fallback

const rowNumber = (row: DatabaseRow, key: string, fallback = 0) =>
  typeof row[key] === 'number' ? row[key] as number : fallback

const rowId = (row: DatabaseRow, key: string) =>
  typeof row[key] === 'string' || typeof row[key] === 'number' ? String(row[key]) : ''

const rowStringArray = (value: unknown) =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []

const profileFromRow = (value: unknown, user?: User): PublicProfile | null => {
  if (!value || typeof value !== 'object') return null
  const row = value as DatabaseRow
  const metadata = user?.user_metadata ?? {}
  const metadataString = (key: string) =>
    typeof metadata[key] === 'string' ? metadata[key] as string : ''
  const id = rowString(row, 'id', user?.id ?? '')
  if (!id) return null
  return {
    id,
    fullName: rowString(row, 'full_name', rowString(row, 'display_name', metadataString('full_name'))),
    username: rowString(row, 'username', metadataString('username')),
    wilaya: rowString(row, 'wilaya', metadataString('wilaya')),
    avatarUrl: rowString(row, 'avatar_url', rowString(row, 'avatar', metadataString('avatar_url'))),
    bio: rowString(row, 'bio'),
    coins: rowNumber(row, 'coins'),
    isVerified: row.is_verified === true,
    isBusiness: row.is_business === true,
    followers: rowNumber(row, 'followers', rowNumber(row, 'followers_count')),
    following: rowNumber(row, 'following', rowNumber(row, 'following_count')),
  }
}

const mapStoreProduct = (value: unknown): StoreProduct | null => {
  if (!value || typeof value !== 'object') return null
  const row = value as DatabaseRow
  const mediaValue = Array.isArray(row.media) ? row.media : []
  const media = mediaValue.flatMap((item, index) => {
    if (!item || typeof item !== 'object') return []
    const record = item as DatabaseRow
    const url = rowString(record, 'url')
    if (!url) return []
    return [{
      id: rowString(record, 'id', `${rowString(row, 'id')}-media-${index}`),
      type: rowString(record, 'type') === 'video' ? 'video' as const : 'image' as const,
      url,
    }]
  })
  const colors = Array.isArray(row.colors)
    ? row.colors.flatMap((item) => {
        if (!item || typeof item !== 'object') return []
        const color = item as DatabaseRow
        const name = rowString(color, 'name')
        return name ? [{ name, hex: rowString(color, 'hex', '#3B82F6') }] : []
      })
    : []
  const id = rowString(row, 'id')
  const storeId = rowString(row, 'store_id', rowString(row, 'storeId'))
  if (!id || !storeId) return null
  return {
    id,
    storeId,
    title: rowString(row, 'title'),
    media,
    price: rowNumber(row, 'price'),
    ...(typeof row.original_price === 'number' ? { originalPrice: row.original_price } : {}),
    stock: rowNumber(row, 'stock'),
    hasSizes: row.has_sizes === true,
    hasColors: row.has_colors === true,
    sizes: rowStringArray(row.sizes),
    colors,
    description: rowString(row, 'description'),
    createdAt: rowString(row, 'created_at', new Date(0).toISOString()),
  }
}

const mapStoreConfig = (value: unknown, products: StoreProduct[]): StoreConfig | null => {
  if (!value || typeof value !== 'object') return null
  const row = value as DatabaseRow
  const id = rowString(row, 'id')
  const merchantId = rowString(row, 'merchant_id')
  if (!id || !merchantId) return null
  const allowedWilayas = rowStringArray(row.allowed_wilayas).filter(
    (wilaya): wilaya is (typeof TUNISIAN_WILAYAS)[number] =>
      TUNISIAN_WILAYAS.includes(wilaya as (typeof TUNISIAN_WILAYAS)[number]),
  )
  const deliveryScope = rowString(row, 'delivery_scope') === 'CUSTOM' ? 'CUSTOM' : 'ALL_24'
  return {
    id,
    merchantId,
    storeName: rowString(row, 'store_name', 'Nextera Store'),
    products: products.filter((product) => product.storeId === id),
    announcementText: rowString(row, 'announcement_text'),
    deliveryPrice: rowNumber(row, 'delivery_price'),
    deliveryScope,
    allowedWilayas: deliveryScope === 'ALL_24' ? [...TUNISIAN_WILAYAS] : allowedWilayas,
  }
}

const mapTaggedProduct = (product: StoreProduct): TaggedProduct => ({
  id: product.id,
  title: product.title,
  priceTND: product.price,
  images: product.media.map((media) => media.url),
  description: product.description,
  stockStatus: product.stock <= 0 ? 'out-of-stock' : product.stock <= 4 ? 'low-stock' : 'in-stock',
  hasSizes: product.hasSizes,
  hasColors: product.hasColors,
  sizes: product.sizes,
  colors: product.colors?.map((color) => color.name),
})

const mapPost = (
  value: unknown,
  profiles: Map<string, PublicProfile>,
  products: Map<string, StoreProduct>,
): PostItem | null => {
  if (!value || typeof value !== 'object') return null
  const row = value as DatabaseRow
  const id = rowId(row, 'id')
  const authorId = rowString(row, 'user_id', rowString(row, 'author_id', rowString(row, 'profile_id')))
  const profile = profiles.get(authorId)
  const caption = rowString(row, 'caption', rowString(row, 'content'))
  if (!id || !profile || !caption) return null
  const mediaUrls = rowStringArray(row.media_urls)
  const media = Array.isArray(row.media)
    ? row.media.flatMap((item) => {
        if (typeof item === 'string') return [item]
        if (!item || typeof item !== 'object') return []
        const url = rowString(item as DatabaseRow, 'url')
        return url ? [url] : []
      })
    : []
  const urls = mediaUrls.length ? mediaUrls : media
  const mediaType = rowString(row, 'media_type', rowString(row, 'type')) === 'video' ? 'video' : 'photo'
  if (!urls.length) return null
  const taggedProductId = rowString(row, 'tagged_product_id')
  const taggedProduct = products.get(taggedProductId)
  const hashtags = rowStringArray(row.hashtags)
  return {
    id,
    author: {
      id: profile.id,
      name: profile.fullName || profile.username,
      handle: profile.username,
      avatar: profile.avatarUrl,
      isVerified: profile.isVerified,
      isBusinessMode: profile.isBusiness,
    },
    mediaType,
    mediaUrls: urls,
    ...(typeof row.duration_seconds === 'number' ? { durationSeconds: row.duration_seconds } : {}),
    caption,
    hashtags: hashtags.length
      ? hashtags
      : Array.from(new Set(caption.match(/#[\p{L}\p{N}_]+/gu) ?? [])),
    likesCount: rowNumber(row, 'likes_count', rowNumber(row, 'likes')),
    commentsCount: rowNumber(row, 'comments_count', rowNumber(row, 'comments')),
    repostsCount: rowNumber(row, 'reposts_count', rowNumber(row, 'reposts')),
    ...(typeof row.views_count === 'number' ? { viewsCount: row.views_count } : {}),
    isLiked: false,
    isReposted: false,
    isSponsored: row.is_sponsored === true,
    ...(taggedProduct ? { taggedProduct: mapTaggedProduct(taggedProduct) } : {}),
  }
}

const mapCodOrder = (value: unknown): CodOrder | null => {
  if (!value || typeof value !== 'object') return null
  const row = value as DatabaseRow
  const status = rowString(row, 'status', 'pending')
  const wilaya = rowString(row, 'wilaya')
  if (!rowString(row, 'id') || !TUNISIAN_WILAYAS.includes(wilaya as (typeof TUNISIAN_WILAYAS)[number])) {
    return null
  }
  return {
    id: rowString(row, 'id'),
    productId: rowString(row, 'product_id'),
    productTitle: rowString(row, 'product_title'),
    merchantId: rowString(row, 'merchant_id'),
    customerName: rowString(row, 'customer_name'),
    customerPhone: rowString(row, 'customer_phone'),
    wilaya: wilaya as CodOrder['wilaya'],
    address: rowString(row, 'address'),
    selectedSize: rowString(row, 'selected_size') || undefined,
    selectedColor: rowString(row, 'selected_color') || undefined,
    quantity: rowNumber(row, 'quantity', 1),
    deliveryFee: rowNumber(row, 'delivery_fee'),
    totalPrice: rowNumber(row, 'total_price'),
    status: status === 'accepted' ? 'confirmed' : status === 'rejected' ? 'cancelled' :
      status === 'confirmed' || status === 'shipped' || status === 'delivered' || status === 'cancelled'
        ? status
        : 'pending',
  }
}

const guestGateCopy = {
  EN: {
    message: 'Create an account to enjoy all Nextera features.',
    createAccount: 'Create an account',
    close: 'Close',
  },
  FR: {
    message: 'Créez un compte pour profiter de toutes les fonctionnalités de Nextera.',
    createAccount: 'Créer un compte',
    close: 'Fermer',
  },
  AR: {
    message: 'أنشئ حسابًا للاستفادة من جميع ميزات Nextera.',
    createAccount: 'إنشاء حساب',
    close: 'إغلاق',
  },
} satisfies Record<Locale, Record<string, string>>

type FeedTab = 'forYou' | 'following' | 'marketplace'
type HeaderTab = FeedTab | 'explore'
type NavigationSection = 'feed' | 'explore' | 'messages' | 'create' | 'profile'
type SearchCategory = 'all' | 'accounts' | 'products' | 'videos'
type SearchAccount = {
  id: string
  name: string
  handle: string
  avatar: string
  isVerified: boolean
  isCurrentUser: boolean
  storeName?: string
  wilayaLabel?: string
}
type SearchProduct = {
  item: StoreProduct
  store: MarketplaceStore
}
type UserNotification = {
  id: string
  type: string
  title: string
  body: string
  createdAt: string
  isRead: boolean
}

const globalSearchCopy = {
  EN: {
    all: 'All',
    accounts: 'Accounts',
    products: 'Products',
    videos: 'Videos',
    accountsHeading: 'Accounts & Stores',
    productsHeading: 'Products',
    videosHeading: 'Videos & Posts',
    follow: 'Follow',
    following: 'Following',
    store: 'Store',
    creator: 'Creator',
    you: 'You',
    verified: 'Verified',
    photo: 'Photo',
    video: 'Video',
    empty: 'No matching results.',
    clear: 'Clear search',
    globalPlaceholder: 'Search creators, stores, products, videos...',
    marketplacePlaceholder: 'Search products and stores...',
    explorePlaceholder: 'Search videos, creators, hashtags...',
    profilePlaceholder: 'Search people, stores, products...',
  },
  FR: {
    all: 'Tout',
    accounts: 'Comptes',
    products: 'Produits',
    videos: 'Vidéos',
    accountsHeading: 'Comptes et boutiques',
    productsHeading: 'Produits',
    videosHeading: 'Vidéos et publications',
    follow: 'Suivre',
    following: 'Suivi',
    store: 'Boutique',
    creator: 'Créateur',
    you: 'Vous',
    verified: 'Vérifié',
    photo: 'Photo',
    video: 'Vidéo',
    empty: 'Aucun résultat correspondant.',
    clear: 'Effacer la recherche',
    globalPlaceholder: 'Rechercher produits, créateurs, vidéos...',
    marketplacePlaceholder: 'Rechercher produits et boutiques...',
    explorePlaceholder: 'Rechercher vidéos, créateurs, hashtags...',
    profilePlaceholder: 'Rechercher personnes, boutiques, produits...',
  },
  AR: {
    all: 'الكل',
    accounts: 'الحسابات',
    products: 'المنتجات',
    videos: 'الفيديوهات',
    accountsHeading: 'الحسابات والمتاجر',
    productsHeading: 'المنتجات',
    videosHeading: 'الفيديوهات والمنشورات',
    follow: 'متابعة',
    following: 'تتابعه',
    store: 'متجر',
    creator: 'صانع محتوى',
    you: 'أنت',
    verified: 'موثّق',
    photo: 'صورة',
    video: 'فيديو',
    empty: 'لا توجد نتائج مطابقة.',
    clear: 'مسح البحث',
    globalPlaceholder: 'ابحث عن صناع المحتوى والمتاجر والمنتجات والفيديوهات...',
    marketplacePlaceholder: 'ابحث عن المنتجات والمتاجر...',
    explorePlaceholder: 'ابحث عن الفيديوهات وصناع المحتوى والوسوم...',
    profilePlaceholder: 'ابحث عن الأشخاص والمتاجر والمنتجات...',
  },
} satisfies Record<Locale, Record<string, string>>

type GlobalSearchCopy = (typeof globalSearchCopy)[Locale]

function GlobalSearchResults({
  locale,
  category,
  copy,
  accounts,
  products,
  posts,
  hashtags,
  followedUserIds,
  onCategoryChange,
  onToggleFollow,
  onOpenProduct,
  onOpenPost,
  onOpenHashtag,
  onOpenAccount,
}: {
  locale: Locale
  category: SearchCategory
  copy: GlobalSearchCopy
  accounts: SearchAccount[]
  products: SearchProduct[]
  posts: PostItem[]
  hashtags: string[]
  followedUserIds: string[]
  onCategoryChange: (category: SearchCategory) => void
  onToggleFollow: (userId: string) => void
  onOpenProduct: (product: SearchProduct) => void
  onOpenPost: (post: PostItem) => void
  onOpenHashtag: (hashtag: string) => void
  onOpenAccount?: (userId: string) => void
}) {
  const categories: SearchCategory[] = ['all', 'accounts', 'products', 'videos']
  const shownAccounts = category === 'all' || category === 'accounts'
    ? category === 'all' ? accounts.slice(0, 3) : accounts
    : []
  const shownProducts = category === 'all' || category === 'products'
    ? category === 'all' ? products.slice(0, 3) : products
    : []
  const shownPosts = category === 'all' || category === 'videos'
    ? category === 'all' ? posts.slice(0, 3) : posts
    : []
  const shownHashtags = category === 'all' || category === 'videos' ? hashtags : []
  const hasResults = shownAccounts.length + shownProducts.length + shownPosts.length + shownHashtags.length > 0
  const wilayaLabel = (wilaya: MarketplaceStore['wilaya']) =>
    WILAYA_LABELS[locale][TUNISIAN_WILAYAS.indexOf(wilaya)]

  return (
    <div
      aria-label={locale === 'AR' ? 'نتائج البحث' : locale === 'FR' ? 'Résultats de recherche' : 'Search results'}
      className="fixed left-2 right-2 top-[7.25rem] z-[60] mx-auto flex max-h-[calc(100dvh-9rem)] w-auto max-w-[32rem] flex-col overflow-hidden rounded-xl border border-[var(--app-border)] bg-[var(--app-background)] shadow-2xl md:left-1/2 md:right-auto md:top-[4.25rem] md:w-[min(32rem,calc(100vw-1rem))] md:-translate-x-1/2 md:max-h-[calc(100dvh-5rem)]"
      data-global-search
      dir={locale === 'AR' ? 'rtl' : 'ltr'}
      role="region"
    >
      <div className="no-scrollbar flex shrink-0 gap-2 overflow-x-auto border-b border-[var(--app-border)] p-3" role="tablist">
        {categories.map((option) => (
          <button
            aria-selected={category === option}
            className={`min-h-9 shrink-0 rounded-full px-3 text-xs font-semibold transition ${category === option ? 'bg-[#3B82F6] text-white' : 'border border-[var(--app-border)] text-[var(--app-muted)] hover:text-[var(--app-text)]'}`}
            key={option}
            onClick={() => onCategoryChange(option)}
            role="tab"
            type="button"
          >
            {copy[option]}
          </button>
        ))}
      </div>
      <div aria-live="polite" className="min-h-0 overflow-y-auto p-2">
        {!hasResults && <p className="px-3 py-8 text-center text-sm text-[var(--app-muted)]">{copy.empty}</p>}
        {shownAccounts.length > 0 && (
          <section className="min-w-0" aria-label={copy.accountsHeading}>
            <h2 className="px-2 py-2 text-xs font-semibold text-[var(--app-muted)]">{copy.accountsHeading}</h2>
            <div className="space-y-1">
              {shownAccounts.map((account) => {
                const isFollowing = followedUserIds.includes(account.id)
                return (
                  <div className="flex min-w-0 items-center gap-2 rounded-lg p-2 hover:bg-[var(--app-surface)]" key={account.id}>
                    <button className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => onOpenAccount?.(account.id)} type="button">
                      <img alt="" className="size-10 shrink-0 rounded-full object-cover" src={account.avatar} />
                      <div className="min-w-0 flex-1">
                        <p className="flex min-w-0 items-center gap-1 text-sm font-semibold">
                          <span className="truncate">{account.storeName ?? account.name}</span>
                          {account.isVerified && <BadgeCheck aria-label={copy.verified} className="shrink-0 text-[#3B82F6]" fill="currentColor" size={14} />}
                        </p>
                        <p className="truncate text-xs text-[var(--app-muted)]">
                          {account.storeName ? `${copy.store} · ` : `${copy.creator} · `}@{account.handle}
                          {account.wilayaLabel ? ` · ${account.wilayaLabel}` : ''}
                        </p>
                      </div>
                    </button>
                    {account.isCurrentUser ? (
                      <span className="shrink-0 text-xs text-[var(--app-muted)]">{copy.you}</span>
                    ) : (
                      <button
                        aria-pressed={isFollowing}
                        className={`min-h-9 shrink-0 rounded-lg px-2.5 text-xs font-semibold ${isFollowing ? 'border border-[var(--app-border)] text-[var(--app-muted)]' : 'bg-[#3B82F6] text-white'}`}
                        onClick={() => onToggleFollow(account.id)}
                        type="button"
                      >
                        {isFollowing ? copy.following : copy.follow}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        )}
        {shownProducts.length > 0 && (
          <section className="min-w-0" aria-label={copy.productsHeading}>
            <h2 className="px-2 py-2 text-xs font-semibold text-[var(--app-muted)]">{copy.productsHeading}</h2>
            <div className="space-y-1">
              {shownProducts.map(({ item, store }) => (
                <button
                  className="flex w-full min-w-0 items-center gap-3 rounded-lg p-2 text-left transition hover:bg-[var(--app-surface)]"
                  key={`${store.config.id}-${item.id}`}
                  onClick={() => onOpenProduct({ item, store })}
                  type="button"
                >
                  <img alt="" className="size-12 shrink-0 rounded-lg object-cover" src={item.media[0]?.url ?? store.avatar} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{item.title}</span>
                    <span className="mt-0.5 block truncate text-xs text-[var(--app-muted)]">{store.config.storeName} · {wilayaLabel(store.wilaya)}</span>
                    <span className="mt-0.5 block text-xs font-semibold text-[#3B82F6]">{item.price.toFixed(3)} TND</span>
                  </span>
                  <Store aria-hidden="true" className="shrink-0 text-[var(--app-muted)]" size={16} />
                </button>
              ))}
            </div>
          </section>
        )}
        {(shownPosts.length > 0 || shownHashtags.length > 0) && (
          <section className="min-w-0" aria-label={copy.videosHeading}>
            <h2 className="px-2 py-2 text-xs font-semibold text-[var(--app-muted)]">{copy.videosHeading}</h2>
            <div className="space-y-1">
              {shownPosts.map((post) => (
                <button
                  className="flex w-full min-w-0 items-center gap-3 rounded-lg p-2 text-left transition hover:bg-[var(--app-surface)]"
                  key={post.id}
                  onClick={() => onOpenPost(post)}
                  type="button"
                >
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-[var(--app-surface)]">
                    <img alt="" className="size-full object-cover" src={post.mediaType === 'photo' ? post.mediaUrls[0] : post.author.avatar} />
                    {post.mediaType === 'video' && <Play aria-hidden="true" className="absolute inset-0 m-auto text-white drop-shadow" fill="currentColor" size={16} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block line-clamp-2 text-sm font-medium">{post.caption}</span>
                    <span className="mt-1 block truncate text-xs text-[var(--app-muted)]">@{post.author.handle} · {post.mediaType === 'video' ? copy.video : copy.photo}</span>
                  </span>
                </button>
              ))}
            </div>
            {shownHashtags.length > 0 && (
              <div className="flex min-w-0 flex-wrap gap-2 px-2 pb-2 pt-1">
                {shownHashtags.map((hashtag) => (
                  <button
                    className="max-w-full truncate rounded-full border border-[#3B82F6]/35 px-3 py-1.5 text-xs font-semibold text-[#3B82F6]"
                    key={hashtag}
                    onClick={() => onOpenHashtag(hashtag)}
                    type="button"
                  >
                    {hashtag}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  )
}

function App() {
  const [locale, setLocale] = useState<Locale>('EN')
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authUser, setAuthUser] = useState<User | null>(null)
  const [profileRole, setProfileRole] = useState<string | null>(null)
  const [isGuest, setIsGuest] = useState(false)
  const [isGuestGateOpen, setIsGuestGateOpen] = useState(false)
  const [authInitialMode, setAuthInitialMode] = useState<'sign-in' | 'create-account'>('sign-in')
  const [activePage, setActivePage] = useState<'feed' | 'profile'>('feed')
  const [activeSection, setActiveSection] = useState<NavigationSection>('feed')
  const [feedTab, setFeedTab] = useState<FeedTab>('forYou')
  const [feedSearchQuery, setFeedSearchQuery] = useState('')
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false)
  const [searchCategory, setSearchCategory] = useState<SearchCategory>('all')
  const [feedPosts, setFeedPosts] = useState<PostItem[]>([])
  const [publicProfiles, setPublicProfiles] = useState<PublicProfile[]>([])
  const [authProfile, setAuthProfile] = useState<PublicProfile | null>(null)
  const [followedUserIds, setFollowedUserIds] = useState<string[]>([])
  const [selectedViewingProfileId, setSelectedViewingProfileId] = useState<string | null>(null)
  const [selectedSearchProduct, setSelectedSearchProduct] = useState<SearchProduct | null>(null)
  const [activeChatThread, setActiveChatThread] = useState<ChatThread | null>(null)
  const [feedRefreshKey, setFeedRefreshKey] = useState(0)
  const [feedFilterResetKey, setFeedFilterResetKey] = useState(0)
  const [createPostOpen, setCreatePostOpen] = useState(false)
  const [settingsReturnPage, setSettingsReturnPage] = useState<'feed' | 'profile'>('feed')
  const [profileSettingsSection, setProfileSettingsSection] = useState<
    'preferences' | 'coins' | 'rewards' | undefined
  >()
  const [navigationNotice, setNavigationNotice] = useState('')
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [notifications, setNotifications] = useState<UserNotification[]>([])
  const [notificationError, setNotificationError] = useState('')
  const [contentLoading, setContentLoading] = useState(false)
  const [contentError, setContentError] = useState('')
  const [availableCoins, setAvailableCoins] = useState(0)
  const [betaCoinBalances, setBetaCoinBalances] = useState<Record<string, number>>({})
  const [moderationReports, setModerationReports] = useState<ModerationReport[]>([])
  const [isVerified, setIsVerified] = useState(false)
  const [isBusinessMode, setIsBusinessMode] = useState(false)
  const [requireVerifiedForRewards, setRequireVerifiedForRewards] = useState(true)
  const [verifiedSubscription, setVerifiedSubscription] =
    useState<VerifiedSubscription | null>(null)
  const [subscriptionHistory, setSubscriptionHistory] =
    useState<SubscriptionHistoryEntry[]>([])
  const [codOrders, setCodOrders] = useState<CodOrder[]>([])
  const [marketplaceProducts, setMarketplaceProducts] = useState<StoreProduct[]>([])
  const [merchantStores, setMerchantStores] = useState<StoreConfig[]>([])
  const [boostPostId, setBoostPostId] = useState<string>()
  const [sponsoredPostIds, setSponsoredPostIds] = useState<string[]>([])
  const headerCopy = getProfileCopy(locale)
  const mobileNavigation: { key: NavigationSection; icon: typeof Home }[] = [
    { key: 'feed', icon: Home },
    { key: 'explore', icon: Compass },
    { key: 'messages', icon: MessageCircle },
    { key: 'create', icon: PlusCircle },
    { key: 'profile', icon: UserRound },
  ]
  const headerTabs = [
    { key: 'forYou', label: locale === 'FR' ? 'Pour vous' : locale === 'AR' ? 'لك' : 'For You' },
    { key: 'following', label: locale === 'FR' ? 'Abonnements' : locale === 'AR' ? 'تتابعهم' : 'Following' },
    { key: 'marketplace', label: locale === 'FR' ? 'Marketplace' : locale === 'AR' ? 'السوق' : 'Marketplace' },
    { key: 'explore', label: locale === 'FR' ? 'Explorer' : locale === 'AR' ? 'استكشف' : 'Explore' },
  ] as const
  const isMarketplaceView = activePage === 'feed' && activeSection !== 'explore' && feedTab === 'marketplace'
  const searchCopy = globalSearchCopy[locale]
  const searchPlaceholder = isMarketplaceView
    ? searchCopy.marketplacePlaceholder
    : activeSection === 'explore'
      ? searchCopy.explorePlaceholder
      : activePage === 'profile'
        ? searchCopy.profilePlaceholder
        : searchCopy.globalPlaceholder
  const currentProfile = authProfile ?? (authUser ? profileFromRow({}, authUser) : null)
  const feedPostsWithCurrentBadge = feedPosts.map((post) =>
    post.author.id === currentProfile?.id
      ? {
          ...post,
          author: {
            ...post.author,
            isVerified: currentProfile?.isVerified ?? isVerified,
            isBusinessMode,
          },
        }
      : post,
  )
  const marketplaceStores = buildMarketplaceStores(merchantStores, publicProfiles)
  const currentStoreConfig = useMemo(
    () => merchantStores.find((store) => store.merchantId === authUser?.id) ?? {
      id: '',
      merchantId: authUser?.id ?? '',
      storeName: '',
      products: [],
      announcementText: '',
      deliveryPrice: 0,
      deliveryScope: 'ALL_24' as const,
      allowedWilayas: [...TUNISIAN_WILAYAS],
    },
    [authUser?.id, merchantStores],
  )
  const isSuperAdmin = Boolean(
    authUser && (profileRole === 'super_admin' || isSuperAdminEmail(authUser.email)),
  )
  const searchAuthors = [...new Map(
    [
      ...publicProfiles.map((profile) => ({
        id: profile.id,
        name: profile.fullName || profile.username,
        handle: profile.username,
        avatar: profile.avatarUrl,
        isVerified: profile.isVerified,
        isBusinessMode: profile.isBusiness,
      })),
      ...(currentProfile
        ? [{
            id: currentProfile.id,
            name: currentProfile.fullName || currentProfile.username,
            handle: currentProfile.username,
            avatar: currentProfile.avatarUrl,
            isVerified,
            isBusinessMode,
          }]
        : []),
    ].map((author) => [author.id, author] as const),
  ).values()]
  const betaUsers: BetaUser[] = publicProfiles.map((profile) => ({
    id: profile.id,
    name: profile.fullName || profile.username,
    handle: profile.username,
    avatar: profile.avatarUrl,
    isMerchant: profile.isBusiness,
  }))
  const chatContacts: ChatContact[] = publicProfiles
    .filter((profile) => profile.id !== authUser?.id)
    .map((profile) => ({
      id: profile.id,
      name: profile.fullName || profile.username,
      handle: profile.username,
      avatar: profile.avatarUrl,
    }))
  const matchingSearchAccounts: SearchAccount[] = searchAuthors.flatMap((author) => {
    const store = marketplaceStores.find((candidate) => candidate.config.merchantId === author.id)
    const wilayaLabel = store
      ? WILAYA_LABELS[locale][TUNISIAN_WILAYAS.indexOf(store.wilaya)]
      : undefined
    const account: SearchAccount = {
      id: author.id,
      name: author.name,
      handle: author.handle,
      avatar: author.avatar,
      isVerified: author.isVerified,
      isCurrentUser: author.id === authUser?.id,
      storeName: store?.config.storeName,
      wilayaLabel,
    }
    const searchable = `${account.name} ${account.handle} ${account.storeName ?? ''} ${account.wilayaLabel ?? ''}`.toLocaleLowerCase()
    return searchable.includes(feedSearchQuery.trim().toLocaleLowerCase()) ? [account] : []
  })
  const matchingSearchProducts: SearchProduct[] = marketplaceStores.flatMap((store) =>
    store.config.products
      .filter((item) => item.stock > 0)
      .filter((item) => {
        const wilayaLabel = WILAYA_LABELS[locale][TUNISIAN_WILAYAS.indexOf(store.wilaya)]
        const searchable = `${item.title} ${item.description} ${store.config.storeName} ${wilayaLabel}`.toLocaleLowerCase()
        return searchable.includes(feedSearchQuery.trim().toLocaleLowerCase())
      })
      .map((item) => ({ item, store })),
  )
  const matchingSearchPosts = feedPostsWithCurrentBadge
    .filter((post) => {
      const searchable = `${post.author.name} ${post.author.handle} ${post.caption} ${post.hashtags.join(' ')} ${post.taggedProduct?.title ?? ''}`.toLocaleLowerCase()
      return searchable.includes(feedSearchQuery.trim().toLocaleLowerCase())
    })
    .sort((left, right) =>
      (right.likesCount + right.commentsCount + (right.viewsCount ?? 0)) -
      (left.likesCount + left.commentsCount + (left.viewsCount ?? 0)),
    )
  const matchingSearchHashtags = [...new Set([
    ...feedPostsWithCurrentBadge.flatMap((post) => post.hashtags),
  ])].filter((hashtag) => hashtag.toLocaleLowerCase().includes(feedSearchQuery.trim().toLocaleLowerCase()))
  useBodyScrollLock(isNotificationsOpen || isGuestGateOpen || Boolean(selectedSearchProduct))

  useEffect(() => {
    const stopMonitor = startHealthMonitor()
    return () => stopMonitor()
  }, [])

  useEffect(() => {
    let activeUserId: string | null = null
    const loadProfile = async (user: User) => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle()
      if (activeUserId !== user.id) return
      if (error) {
        console.error('Unable to load the signed-in profile from Supabase.', error)
        recordDiagnostic('failed-action', `Profile sync failed: ${error.message}`)
      } else if (data) {
        const row = data as DatabaseRow
        const profile = profileFromRow(row, user)
        setAuthProfile(profile)
        setProfileRole(rowString(row, 'role') || null)
        setAvailableCoins(profile?.coins ?? 0)
        setIsBusinessMode(profile?.isBusiness ?? false)
        const expiresAt = rowString(row, 'verified_expires_at')
        const verified = row.is_verified === true &&
          (!expiresAt || new Date(expiresAt).getTime() > Date.now())
        setIsVerified(verified)
        setVerifiedSubscription(verified && expiresAt
          ? { startDate: user.created_at, endDate: expiresAt, status: 'active' }
          : null)
      } else {
        setAuthProfile(profileFromRow({}, user))
      }

      const { data: orders, error: ordersError } = await supabase
        .from('cod_orders')
        .select('*')
        .eq('merchant_id', user.id)
        .order('created_at', { ascending: false })
      if (activeUserId !== user.id) return
      if (ordersError) {
        console.error('Unable to load merchant COD orders from Supabase.', ordersError)
        recordDiagnostic('failed-action', `COD order sync failed: ${ordersError.message}`)
      } else {
        setCodOrders((orders ?? []).map(mapCodOrder).filter((order): order is CodOrder => order !== null))
      }
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null
      const userChanged = activeUserId !== (user?.id ?? null)
      activeUserId = user?.id ?? null
      setAuthUser(user)
      setIsAuthenticated(Boolean(user))
      setIsGuest(false)
      setProfileRole(null)
      setAuthProfile(user ? profileFromRow({}, user) : null)
      if (!user) {
        setCodOrders([])
        setFeedPosts([])
        setPublicProfiles([])
        setNotifications([])
        setIsVerified(false)
        setIsBusinessMode(false)
        setVerifiedSubscription(null)
        setAvailableCoins(0)
        setMerchantStores([])
        setMarketplaceProducts([])
        setContentError('')
        setNotificationError('')
        return
      }
      if (userChanged) {
        setCodOrders([])
        setFeedPosts([])
        setPublicProfiles([])
        setNotifications([])
        setAvailableCoins(0)
        setIsVerified(false)
        setIsBusinessMode(false)
        setVerifiedSubscription(null)
        setMerchantStores([])
        setMarketplaceProducts([])
        setContentError('')
      }
      window.setTimeout(() => void loadProfile(user), 0)
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    let active = true
    const loadPublicContent = async () => {
      setContentLoading(true)
      setContentError('')
      const [profilesResult, postsResult, storesResult, productsResult] = await Promise.all([
        supabase.from('profiles').select('*'),
        supabase.from('posts').select('*').order('created_at', { ascending: false }),
        supabase.from('stores').select('*'),
        supabase.from('store_products').select('*'),
      ])
      if (!active) return
      const errors = [
        ['profile', profilesResult.error],
        ['post', postsResult.error],
        ['store', storesResult.error],
        ['product', productsResult.error],
      ] as const
      const failures = errors.filter((entry) => entry[1])
      for (const [label, error] of failures) {
        console.error(`Unable to load Supabase ${label} data.`, error)
        recordDiagnostic('failed-action', `${label} data sync failed: ${error?.message ?? 'Unknown error'}`)
      }
      if (failures.length) {
        setContentError(locale === 'FR'
          ? 'Impossible de charger le contenu Supabase. Réessayez plus tard.'
          : locale === 'AR'
            ? 'تعذر تحميل محتوى Supabase. حاول مرة أخرى لاحقًا.'
            : 'Unable to load Supabase content. Please try again later.')
      }

      const profiles = (profilesResult.data ?? [])
        .map((row) => profileFromRow(row as DatabaseRow))
        .filter((profile): profile is PublicProfile => profile !== null)
      const signedInProfile = authUser ? profileFromRow({}, authUser) : null
      if (signedInProfile && !profiles.some((profile) => profile.id === signedInProfile.id)) {
        profiles.push(authProfile ?? signedInProfile)
      }
      setPublicProfiles(profiles)

      const products = (productsResult.data ?? [])
        .map(mapStoreProduct)
        .filter((product): product is StoreProduct => product !== null)
      const stores = (storesResult.data ?? [])
        .map((store) => mapStoreConfig(store, products))
        .filter((store): store is StoreConfig => store !== null)
      setMerchantStores(stores)
      const currentStore = stores.find((store) => store.merchantId === authUser?.id)
      setMarketplaceProducts(currentStore?.products ?? [])

      const profileMap = new Map(profiles.map((profile) => [profile.id, profile]))
      const productMap = new Map(products.map((product) => [product.id, product]))
      const posts = (postsResult.data ?? [])
        .map((post) => mapPost(post, profileMap, productMap))
        .filter((post): post is PostItem => post !== null)
      setFeedPosts(posts)
      setContentLoading(false)
    }
    void loadPublicContent().catch((error: unknown) => {
      if (!active) return
      console.error('Unable to load Supabase content.', error)
      recordDiagnostic('failed-action', `Supabase content load failed: ${String(error)}`)
      setContentError(locale === 'FR'
        ? 'Impossible de charger le contenu Supabase. Réessayez plus tard.'
        : locale === 'AR'
          ? 'تعذر تحميل محتوى Supabase. حاول مرة أخرى لاحقًا.'
          : 'Unable to load Supabase content. Please try again later.')
      setContentLoading(false)
    })
    return () => {
      active = false
    }
  }, [authUser?.id, locale])

  useEffect(() => {
    if (!authUser) {
      setNotifications([])
      setNotificationError('')
      return
    }
    let active = true
    const loadNotifications = async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', authUser.id)
        .order('created_at', { ascending: false })
      if (!active) return
      if (error) {
        console.error('Unable to load user notifications from Supabase.', error)
        recordDiagnostic('failed-action', `Notification sync failed: ${error.message}`)
        setNotificationError(locale === 'FR'
          ? 'Impossible de charger vos notifications.'
          : locale === 'AR'
            ? 'تعذر تحميل إشعاراتك.'
            : 'Unable to load your notifications.')
        return
      }
      setNotificationError('')
      setNotifications((data ?? []).flatMap((value) => {
        const row = value as DatabaseRow
        const id = rowId(row, 'id')
        if (!id) return []
        return [{
          id,
          type: rowString(row, 'type', 'activity'),
          title: rowString(row, 'title', rowString(row, 'type')),
          body: rowString(row, 'body', rowString(row, 'message')),
          createdAt: rowString(row, 'created_at'),
          isRead: row.is_read === true || Boolean(row.read_at),
        }]
      }))
    }
    void loadNotifications()
    const channel = supabase
      .channel(`nextera-notifications-${authUser.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${authUser.id}`,
      }, (payload) => {
        const row = payload.new as DatabaseRow
        const id = rowId(row, 'id')
        if (!id) return
        setNotifications((current) => current.some((item) => item.id === id)
          ? current
          : [{
              id,
              type: rowString(row, 'type', 'activity'),
              title: rowString(row, 'title', rowString(row, 'type')),
              body: rowString(row, 'body', rowString(row, 'message')),
              createdAt: rowString(row, 'created_at'),
              isRead: false,
            }, ...current])
      })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          recordDiagnostic('failed-action', 'Realtime notification subscription failed.')
        }
      })
    return () => {
      active = false
      void supabase.removeChannel(channel)
    }
  }, [authUser?.id, locale])

  useEffect(() => {
    setDiagnosticPageName(
      !isAuthenticated
        ? 'Authentication'
        : activeChatThread
          ? `Messages: ${activeChatThread.merchantName}`
          : selectedSearchProduct
            ? `Storefront: ${selectedSearchProduct.item.title}`
            : activeSection === 'messages'
              ? 'Messages'
              : activePage === 'profile'
                ? 'Profile'
                : activeSection === 'explore'
                  ? 'Explore'
                  : 'Feed',
    )
  }, [activeChatThread, activePage, activeSection, isAuthenticated, selectedSearchProduct])

  useEffect(() => {
    const receiveModerationReport = (event: Event) => {
      const { postId, createdAt } = (event as CustomEvent<{
        postId?: string
        createdAt?: string
      }>).detail ?? {}
      if (!postId || !createdAt) return
      const id = `${postId}-${createdAt}`
      setModerationReports((current) =>
        current.some((report) => report.id === id)
          ? current
          : [...current, { id, postId, createdAt }],
      )
    }
    window.addEventListener('nextera:moderation-alert', receiveModerationReport)
    return () => window.removeEventListener('nextera:moderation-alert', receiveModerationReport)
  }, [])

  useEffect(() => {
    if (!isGlobalSearchOpen) return
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest('[data-global-search]')) {
        setIsGlobalSearchOpen(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsGlobalSearchOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [isGlobalSearchOpen])

  useEffect(() => {
    if (!verifiedSubscription || verifiedSubscription.status !== 'active') return
    const expiresIn = isSubscriptionExpired(verifiedSubscription.endDate)
      ? 0
      : startOfLocalDay(new Date(verifiedSubscription.endDate)).getTime() - Date.now()
    const expireSubscription = () => {
      setVerifiedSubscription((subscription) =>
        subscription && subscription.endDate === verifiedSubscription.endDate
          ? { ...subscription, status: 'expired' }
          : subscription,
      )
      setIsVerified(false)
      setSubscriptionHistory((history) =>
        history.map((entry) =>
          entry.endDate === verifiedSubscription.endDate
            ? { ...entry, status: 'expired' }
            : entry,
        ),
      )
    }
    if (expiresIn <= 0) {
      expireSubscription()
      return
    }
    const timer = window.setTimeout(expireSubscription, expiresIn)
    return () => window.clearTimeout(timer)
  }, [verifiedSubscription])

  const spendCoins = (amount: number) => {
    if (amount <= 0 || availableCoins < amount) {
      recordDiagnostic('failed-action', 'Coin spend blocked: invalid amount or insufficient balance.')
      return false
    }
    setAvailableCoins((balance) => balance - amount)
    return true
  }

  const requireAccount = () => {
    if (!isGuest) return true
    recordDiagnostic('failed-action', 'Blocked action: account authentication is required.', 'info')
    setIsGuestGateOpen(true)
    return false
  }

  const [unreadConversationsCount, setUnreadConversationsCount] = useState(0)

  useEffect(() => {
    if (!authUser?.id) {
      setUnreadConversationsCount(0)
      return
    }
    let active = true
    const fetchUnread = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('conversation_id, is_read, sender_id')
        .eq('is_read', false)
        .neq('sender_id', authUser.id)
      if (!active || error || !data) return
      const unreadConvIds = new Set(data.map((m) => m.conversation_id))
      setUnreadConversationsCount(unreadConvIds.size)
    }
    void fetchUnread()
    const interval = setInterval(fetchUnread, 10000)
    return () => {
      active = false
      clearInterval(interval)
    }
  }, [authUser?.id])

  const openChatWithUser = (user: PublicProfile) => {
    if (!requireAccount()) return
    setActiveChatThread({
      merchantId: user.id,
      merchantName: user.fullName || user.username,
      merchantHandle: user.username,
      merchantAvatar: user.avatarUrl,
      product: null,
      initialMessage: '',
    })
    setSelectedSearchProduct(null)
    setActivePage('feed')
    setActiveSection('messages')
    setIsGlobalSearchOpen(false)
    setNavigationNotice('')
  }
  const openChatThread = (
    storeConfig: StoreConfig,
    _product: StoreProduct,
    _initialMessage: string,
  ) => {
    openChatWithUser({
      id: storeConfig.merchantId,
      fullName: storeConfig.storeName,
      username: storeConfig.merchantId,
      avatarUrl: '',
      wilaya: '',
      bio: '',
      coins: 0,
      isVerified: false,
      isBusiness: true,
      followers: 0,
      following: 0,
    })
  }

  const topUpBetaUserCoins = async (userId: string, amount: 100 | 500) => {
    if (!isSuperAdmin || !authUser) throw new Error('Super admin access is required.')
    const { error } = await supabase.rpc('admin_grant_coins', {
      target_user_id: userId,
      amount,
    })
    if (error) throw error

    const { data, error: profileError } = await supabase
      .from('profiles')
      .select('coins')
      .eq('id', userId)
      .maybeSingle()
    if (profileError) throw profileError
    if (!data) throw new Error('Supabase did not return the updated coin balance.')
    const coins = rowNumber((data ?? {}) as DatabaseRow, 'coins')
    setBetaCoinBalances((balances) => ({ ...balances, [userId]: coins }))
    if (userId === authUser.id) setAvailableCoins(coins)
  }

  const saveStoreProducts = async (products: StoreProduct[], config: StoreConfig) => {
    if (!authUser) throw new Error('Sign in before saving a storefront.')
    const storeFields = {
      merchant_id: authUser.id,
      store_name: sanitizeUserInput(config.storeName.trim(), 100),
      announcement_text: sanitizeUserInput(config.announcementText ?? '', 500),
      delivery_price: config.deliveryPrice,
      delivery_scope: config.deliveryScope,
      allowed_wilayas: config.allowedWilayas,
    }
    const { data: existingStore, error: findStoreError } = await supabase
      .from('stores')
      .select('id')
      .eq('merchant_id', authUser.id)
      .maybeSingle()
    if (findStoreError) throw findStoreError

    const storeResult = existingStore
      ? await supabase.from('stores').update(storeFields).eq('id', existingStore.id).select('id').single()
      : await supabase.from('stores').insert(storeFields).select('id').single()
    if (storeResult.error) throw storeResult.error
    const storeId = rowString(storeResult.data as DatabaseRow, 'id')
    if (!storeId) throw new Error('Supabase did not return the saved storefront ID.')

    const { data: existingProducts, error: findProductsError } = await supabase
      .from('store_products')
      .select('id')
      .eq('store_id', storeId)
    if (findProductsError) throw findProductsError

    const productRows = products.map((product) => ({
      id: product.id,
      store_id: storeId,
      title: sanitizeUserInput(product.title, 120),
      media: product.media,
      price: product.price,
      original_price: product.originalPrice ?? null,
      stock: product.stock,
      has_sizes: product.hasSizes,
      has_colors: product.hasColors,
      sizes: product.sizes ?? [],
      colors: product.colors ?? [],
      description: sanitizeUserInput(product.description, 2000),
      created_at: product.createdAt,
    }))
    if (productRows.length) {
      const { data: savedProducts, error } = await supabase
        .from('store_products')
        .upsert(productRows, { onConflict: 'id' })
        .select('id')
      if (error) throw error
      if (savedProducts?.length !== productRows.length) {
        throw new Error('Supabase did not save every storefront product.')
      }
    }
    const retainedIds = new Set(productRows.map((product) => product.id))
    const removedIds = (existingProducts ?? [])
      .map((product) => rowString(product as DatabaseRow, 'id'))
      .filter((id) => !retainedIds.has(id))
    if (removedIds.length) {
      const { data: deletedProducts, error } = await supabase
        .from('store_products')
        .delete()
        .in('id', removedIds)
        .select('id')
      if (error) throw error
      if (deletedProducts?.length !== removedIds.length) {
        throw new Error('Supabase did not remove every deleted storefront product.')
      }
    }

    const savedConfig = { ...config, id: storeId, merchantId: authUser.id, products }
    setMarketplaceProducts(products)
    setMerchantStores((stores) => [
      ...stores.filter((store) => store.merchantId !== authUser.id),
      savedConfig,
    ])
  }

  const createPost = async (draft: CreatePostDraft) => {
    if (!authUser) throw new Error('Sign in before publishing a post.')
    const bucket = supabase.storage.from('media')
    const uploadedPaths: string[] = []
    let postCreated = false
    try {
      const mediaUrls: string[] = []
      for (const [index, file] of draft.files.entries()) {
        const extension = file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '') || 'jpg'
        const path = `${authUser.id}/${Date.now()}-${index}.${extension}`
        const { error: uploadError } = await bucket.upload(path, file, {
          contentType: file.type,
          upsert: true,
        })
        if (uploadError) throw uploadError
        uploadedPaths.push(path)
        mediaUrls.push(bucket.getPublicUrl(path).data.publicUrl)
      }

      const { data, error } = await supabase
        .from('posts')
        .insert({
          user_id: authUser.id,
          caption: draft.caption,
          hashtags: draft.hashtags,
          media_urls: mediaUrls,
          media_type: draft.mediaType,
          duration_seconds: draft.durationSeconds ?? null,
          tagged_product_id: draft.taggedProductId ?? null,
          is_sponsored: false,
        })
        .select('*')
        .single()
      if (error) throw error
      postCreated = true

      const profileMap = new Map(
        [...publicProfiles, ...(authProfile ? [authProfile] : [])]
          .map((profile) => [profile.id, profile] as const),
      )
      const productMap = new Map(
        merchantStores.flatMap((store) => store.products)
          .map((product) => [product.id, product] as const),
      )
      const savedPost = mapPost(data, profileMap, productMap)
      if (!savedPost) throw new Error('Supabase returned an invalid saved post.')
      setFeedPosts((posts) => [savedPost, ...posts])
    } catch (error) {
      if (uploadedPaths.length && !postCreated) {
        const { error: cleanupError } = await bucket.remove(uploadedPaths)
        if (cleanupError) {
          console.error('Unable to remove uploaded post media after a failed publish.', cleanupError)
        }
      }
      throw error
    }
  }

  const createCodOrder = async (order: CodOrder) => {
    if (!authUser) throw new Error('Sign in before placing a COD order.')
    const { data, error } = await supabase
      .from('cod_orders')
      .insert({
        product_id: order.productId,
        product_title: order.productTitle ?? null,
        merchant_id: order.merchantId,
        customer_id: authUser.id,
        customer_name: order.customerName,
        customer_phone: order.customerPhone,
        wilaya: order.wilaya,
        address: order.address,
        selected_size: order.selectedSize ?? null,
        selected_color: order.selectedColor ?? null,
        quantity: order.quantity,
        delivery_fee: order.deliveryFee,
        total_price: order.totalPrice,
        status: 'pending',
      })
      .select('*')
      .single()
    if (error) throw error
    const savedOrder = mapCodOrder(data)
    if (!savedOrder) throw new Error('Supabase returned an invalid COD order.')
    setCodOrders((orders) => [...orders, savedOrder])
  }

  const subscribeVerifiedBadge = () => {
    const nextSubscription = createSubscriptionPeriod()
    const historyEntry = {
      id: crypto.randomUUID(),
      ...nextSubscription,
    }
    setVerifiedSubscription(nextSubscription)
    setSubscriptionHistory((history) => [...history, historyEntry])
    setIsVerified(true)
  }

  const updateCodOrderStatus = async (
    orderId: string,
    status: 'confirmed' | 'cancelled',
  ) => {
    if (!authUser) throw new Error('Sign in before updating COD orders.')
    const { error } = await supabase
      .from('cod_orders')
      .update({ status: status === 'confirmed' ? 'accepted' : 'rejected' })
      .eq('id', orderId)
      .eq('merchant_id', authUser.id)
      .select('id')
      .single()
    if (error) throw error
    setCodOrders((orders) =>
      orders.map((order) => order.id === orderId ? { ...order, status } : order),
    )
  }

  const navigateToProfile = (
    section?: 'preferences' | 'coins' | 'rewards',
  ) => {
    if (!requireAccount()) return
    setSelectedViewingProfileId(null)
    if (section) setSettingsReturnPage(activePage)
    else setActiveSection('profile')
    setProfileSettingsSection(section)
    setActivePage('profile')
  }

  const refreshActiveView = () => {
    setFeedRefreshKey((key) => key + 1)
    setFeedFilterResetKey((key) => key + 1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const selectHeaderTab = (tab: HeaderTab) => {
    const alreadyActive = tab === 'explore'
      ? activePage === 'feed' && activeSection === 'explore'
      : activePage === 'feed' && activeSection !== 'explore' && feedTab === tab
    setActivePage('feed')
    setFeedTab(tab === 'explore' ? 'marketplace' : tab)
    setActiveSection(tab === 'explore' ? 'explore' : 'feed')
    if (alreadyActive) refreshActiveView()
    else setFeedFilterResetKey((key) => key + 1)
  }

  const openHeaderCreatePost = () => {
    if (!requireAccount()) return
    setActivePage('feed')
    setActiveSection('feed')
    setCreatePostOpen(true)
  }

  const navigateToSection = (section: NavigationSection) => {
    if (section === 'create') {
      openHeaderCreatePost()
      return
    }
    if (section === 'messages') {
      if (!requireAccount()) return
      setActivePage('feed')
      setActiveSection('messages')
      setActiveChatThread(null)
      setIsGlobalSearchOpen(false)
      setNavigationNotice('')
      return
    }

    if (section === 'profile') {
      if (!requireAccount()) return
      setSelectedViewingProfileId(null)
      const alreadyActive = activePage === 'profile'
      setActivePage('profile')
      setActiveSection('profile')
      setProfileSettingsSection(undefined)
      if (alreadyActive) refreshActiveView()
      else setFeedFilterResetKey((key) => key + 1)
      return
    }

    const nextTab = section === 'explore' ? 'marketplace' : 'forYou'
    const alreadyActive = activePage === 'feed' &&
      activeSection === section &&
      feedTab === nextTab
    setNavigationNotice('')
    setActivePage('feed')
    setActiveSection(section)
    setFeedTab(nextTab)
    if (alreadyActive) refreshActiveView()
    else setFeedFilterResetKey((key) => key + 1)
  }

  const selectDiscoverTag = (tag: string) => {
    setFeedSearchQuery(tag)
    setActivePage('feed')
    setActiveSection('explore')
    setFeedTab('marketplace')
    setNavigationNotice('')
    setIsGlobalSearchOpen(false)
    refreshActiveView()
  }

  const updateHeaderSearch = (value: string) => {
    const safeValue = sanitizeUserInput(value, 120)
    if (!feedSearchQuery.trim() && safeValue.trim()) {
      setSearchCategory(isMarketplaceView ? 'products' : 'all')
    }
    setFeedSearchQuery(safeValue)
    setIsGlobalSearchOpen(Boolean(safeValue.trim()))
  }

  const clearHeaderSearch = () => {
    setFeedSearchQuery('')
    setSearchCategory('all')
    setIsGlobalSearchOpen(false)
  }

  const toggleFollowUser = async (targetUserId: string) => {
    if (!authUser || targetUserId === authUser.id) return
    const isCurrentlyFollowing = followedUserIds.includes(targetUserId)
    const nextFollowed = isCurrentlyFollowing
      ? followedUserIds.filter((id) => id !== targetUserId)
      : [...followedUserIds, targetUserId]
    setFollowedUserIds(nextFollowed)

    try {
      if (isCurrentlyFollowing) {
        await supabase
          .from('follows')
          .delete()
          .eq('follower_id', authUser.id)
          .eq('following_id', targetUserId)
      } else {
        await supabase
          .from('follows')
          .insert({
            follower_id: authUser.id,
            following_id: targetUserId,
          })
        await supabase
          .from('notifications')
          .insert({
            user_id: targetUserId,
            type: 'follow',
            title: 'New Follower',
            body: `@${currentProfile?.username || 'someone'} started following you.`,
          })
      }
    } catch (error) {
      console.error('Failed to update follow status in Supabase', error)
      setFollowedUserIds(followedUserIds)
    }
  }

  const openUserProfile = (userId: string) => {
    setSelectedViewingProfileId(userId)
    setActivePage('profile')
    setIsGlobalSearchOpen(false)
    setNavigationNotice('')
  }

  const openSearchPost = (post: PostItem) => {
    setActivePage('feed')
    setActiveSection(post.mediaType === 'video' ? 'explore' : 'feed')
    setFeedTab(post.mediaType === 'video' ? 'marketplace' : 'forYou')
    setFeedSearchQuery(sanitizeUserInput(post.caption, 120))
    setSearchCategory('all')
    setFeedFilterResetKey((key) => key + 1)
    setIsGlobalSearchOpen(false)
  }

  const openSearchHashtag = (hashtag: string) => {
    setActivePage('feed')
    setActiveSection('explore')
    setFeedTab('marketplace')
    setFeedSearchQuery(hashtag)
    setSearchCategory('all')
    setFeedFilterResetKey((key) => key + 1)
    setIsGlobalSearchOpen(false)
  }

  return isAuthenticated ? (
    <div className="app-shell min-h-dvh min-w-0 w-full max-w-full overflow-x-clip bg-[var(--app-background)] text-[var(--app-text)]" data-theme={theme} dir="ltr" lang={locale.toLowerCase()}>
      <header className={`fixed inset-x-0 top-0 z-50 h-28 w-full max-w-full border-b border-[var(--app-border)] backdrop-blur-md md:h-16 ${theme === 'dark' ? 'bg-[#0B0D10]/90' : 'bg-[#F8FAFC]/90'}`} dir="ltr">
        <div className="flex h-14 min-w-0 items-center justify-between gap-2 px-2 md:h-16 md:px-4">
        <button
          aria-label="Nextera"
          className="min-w-0 shrink-0 select-none cursor-pointer text-2xl font-bold tracking-tight text-[var(--app-text)]"
          onClick={() => {
            setActivePage('feed')
            setActiveSection('feed')
            setFeedTab('forYou')
            clearHeaderSearch()
            setProfileSettingsSection(undefined)
            setNavigationNotice('')
            refreshActiveView()
          }}
          type="button"
        >
          Nextera<span className="text-[#3B82F6]">.</span>
        </button>
          <div className="hidden min-w-0 flex-1 items-center justify-center gap-1 md:flex">
            <div className="flex shrink-0 rounded-lg bg-[var(--app-surface)] p-1" role="tablist">
              {headerTabs.map(({ key: tab, label }) => {
                const isActive = tab === 'explore'
                  ? activeSection === 'explore'
                  : activeSection !== 'explore' &&
                    activeSection !== 'messages' &&
                    feedTab === tab
                return (
                  <button
                    aria-selected={isActive}
                    className={`min-h-9 whitespace-nowrap rounded-md px-2 text-[11px] font-semibold lg:px-2.5 lg:text-xs ${isActive ? 'bg-[#3B82F6] text-white' : 'text-[var(--app-muted)]'}`}
                    key={tab}
                    onClick={() => selectHeaderTab(tab)}
                    role="tab"
                    type="button"
                  >
                    {label}
                  </button>
                )
              })}
            </div>
            <div className="relative min-w-0 max-w-[360px] flex-1" data-global-search>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--app-muted)]" size={16} />
              <input
                aria-label={searchPlaceholder}
                className="min-h-10 w-full min-w-0 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] pl-9 pr-9 text-sm outline-none focus:border-[#3B82F6]"
                dir="auto"
                onChange={(event) => updateHeaderSearch(event.target.value)}
                onFocus={() => {
                  if (feedSearchQuery.trim()) setIsGlobalSearchOpen(true)
                }}
                placeholder={searchPlaceholder}
                value={feedSearchQuery}
              />
              {feedSearchQuery && (
                <button
                  aria-label={searchCopy.clear}
                  className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-[var(--app-muted)] hover:bg-[var(--app-background)] hover:text-[var(--app-text)]"
                  onClick={clearHeaderSearch}
                  type="button"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <button
              aria-label={locale === 'FR' ? 'Créer une publication' : locale === 'AR' ? 'إنشاء منشور' : 'Create Post'}
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1 rounded-lg border border-[var(--app-border)] px-2 text-xs font-semibold transition hover:border-[#3B82F6] hover:text-[#3B82F6] lg:gap-2 lg:px-3 lg:text-sm"
              onClick={openHeaderCreatePost}
              type="button"
            >
              <Plus size={16} />
              <span className="hidden text-[11px] md:inline lg:hidden">{locale === 'FR' ? 'Créer' : locale === 'AR' ? 'إنشاء' : 'Create'}</span>
              <span className="hidden lg:inline">{locale === 'FR' ? 'Créer une publication' : locale === 'AR' ? 'إنشاء منشور' : 'Create Post'}</span>
            </button>
          </div>
        <div className="flex shrink-0 items-center gap-1 md:gap-2">
          <button
            aria-label={theme === 'dark' ? headerCopy.nav.switchToLight : headerCopy.nav.switchToDark}
            className="grid size-9 place-items-center rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-muted)] transition hover:text-[#3B82F6]"
            onClick={() => {
              if (requireAccount()) setTheme(theme === 'dark' ? 'light' : 'dark')
            }}
            type="button"
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button
            aria-label={headerCopy.nav.notifications}
            className="relative grid size-9 place-items-center rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-muted)] transition hover:border-[#3B82F6]/50 hover:text-[#3B82F6]"
            onClick={() => {
              if (requireAccount()) setIsNotificationsOpen(true)
            }}
            type="button"
          >
            <Bell size={17} />
            <span className="absolute right-0.5 top-0.5 size-2 rounded-full bg-[#3B82F6] ring-2 ring-[var(--app-background)]" />
          </button>
          <button
            aria-label={headerCopy.nav.settings}
            className="inline-flex size-9 items-center justify-center gap-2 rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-muted)] transition hover:border-[#3B82F6]/50 hover:text-[#3B82F6] sm:w-auto sm:px-3"
            onClick={() => navigateToProfile('preferences')}
            type="button"
          >
            <Settings size={16} />
            <span className="hidden text-sm font-semibold md:inline">{headerCopy.nav.settings}</span>
          </button>
        </div>
        </div>
        <div className="flex h-14 min-w-0 flex-col justify-center gap-1 px-2 md:hidden">
          <nav aria-label={locale === 'FR' ? 'Navigation principale' : locale === 'AR' ? 'التنقل الرئيسي' : 'Main navigation'} className="flex min-w-0 w-full max-w-full items-center gap-1 overflow-x-auto" role="tablist">
            {headerTabs.map(({ key: tab, label }) => {
              const isActive = tab === 'explore'
                ? activeSection === 'explore'
                : activeSection !== 'explore' && feedTab === tab
              return (
                <button
                  aria-selected={isActive}
                  className={`min-h-7 shrink-0 whitespace-nowrap rounded-md px-2 text-[11px] font-semibold ${isActive ? 'bg-[#3B82F6] text-white' : 'text-[var(--app-muted)]'}`}
                  key={tab}
                  onClick={() => selectHeaderTab(tab)}
                  role="tab"
                  type="button"
                >
                  {label}
                </button>
              )
            })}
          </nav>
          <div className="flex min-w-0 items-center gap-1">
            <div className="relative min-w-0 flex-1" data-global-search>
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--app-muted)]" size={15} />
              <input
                aria-label={searchPlaceholder}
                className="min-h-8 w-full min-w-0 rounded-md border border-[var(--app-border)] bg-[var(--app-surface)] pl-8 pr-8 text-xs outline-none focus:border-[#3B82F6]"
                dir="auto"
                onChange={(event) => updateHeaderSearch(event.target.value)}
                onFocus={() => {
                  if (feedSearchQuery.trim()) setIsGlobalSearchOpen(true)
                }}
                placeholder={searchPlaceholder}
                value={feedSearchQuery}
              />
              {feedSearchQuery && (
                <button
                  aria-label={searchCopy.clear}
                  className="absolute right-1 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-[var(--app-muted)] hover:bg-[var(--app-background)] hover:text-[var(--app-text)]"
                  onClick={clearHeaderSearch}
                  type="button"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <button
              aria-label={locale === 'FR' ? 'Créer une publication' : locale === 'AR' ? 'إنشاء منشور' : 'Create Post'}
              className="inline-flex min-h-8 shrink-0 items-center justify-center gap-1 rounded-md border border-[var(--app-border)] px-2 text-xs font-semibold"
              onClick={openHeaderCreatePost}
              type="button"
            >
              <Plus size={15} />
              <span>{locale === 'FR' ? 'Créer' : locale === 'AR' ? 'إنشاء' : 'Create'}</span>
            </button>
          </div>
        </div>
      </header>
      {isGlobalSearchOpen && feedSearchQuery.trim() && (
        <GlobalSearchResults
          locale={locale}
          category={searchCategory}
          copy={searchCopy}
          accounts={matchingSearchAccounts}
          products={matchingSearchProducts}
          posts={matchingSearchPosts}
          hashtags={matchingSearchHashtags}
          followedUserIds={followedUserIds}
          onCategoryChange={setSearchCategory}
          onToggleFollow={toggleFollowUser}
          onOpenProduct={(product) => {
            setSelectedSearchProduct(product)
            setIsGlobalSearchOpen(false)
          }}
          onOpenPost={openSearchPost}
          onOpenHashtag={openSearchHashtag}
          onOpenAccount={openUserProfile}
        />
      )}
      <div className="mx-auto flex min-h-[calc(100dvh-7rem)] min-w-0 w-full max-w-full overflow-x-clip pt-28 md:min-h-[calc(100dvh-4rem)] md:pt-16" dir="ltr">
        <AppSidebar
          activeSection={activeSection}
          locale={locale}
          onDiscoverTag={selectDiscoverTag}
          onNavigate={navigateToSection}
          unreadConversationsCount={unreadConversationsCount}
        />
        <div className="min-w-0 flex-1 md:pl-60">
          <div className={activePage === 'feed' && activeSection !== 'messages' ? 'contents' : 'hidden'}>
            <HomePage
              availableCoins={availableCoins}
              locale={locale}
              currentUser={currentProfile}
              profiles={publicProfiles}
              chatContacts={chatContacts}
              isGuest={isGuest}
              onGuestAction={() => setIsGuestGateOpen(true)}
              isBusinessMode={isBusinessMode}
              isVerified={isVerified}
              isExplore={activeSection === 'explore'}
              mainTab={feedTab}
              contentLoading={contentLoading}
              contentError={contentError}
              filterResetKey={feedFilterResetKey}
              marketplaceProducts={marketplaceProducts}
              merchantStores={merchantStores}
              posts={feedPosts}
              onPostsChange={setFeedPosts}
              onCreatePost={createPost}
              followedUserIds={followedUserIds}
              onToggleFollowUser={toggleFollowUser}
              onOpenProfile={openUserProfile}
              onBoostPost={setBoostPostId}
              searchQuery={feedSearchQuery}
              onClearSearch={() => setFeedSearchQuery('')}
              createPostOpen={createPostOpen}
              onCloseCreatePost={() => setCreatePostOpen(false)}
              onOpenCreatePost={() => setCreatePostOpen(true)}
              onOpenStore={() => navigateToProfile()}
              onNavigateProfile={navigateToProfile}
              onCodOrder={createCodOrder}
              onContact={openChatThread}
              onSpendCoins={spendCoins}
              sponsoredPostIds={sponsoredPostIds}
              theme={theme}
            />
          </div>
          {activePage === 'feed' && activeSection === 'messages' && (
            <UnifiedChatView
              contacts={chatContacts}
              initialThread={activeChatThread}
              key={activeChatThread?.merchantId ?? 'inbox'}
              locale={locale}
              userId={authUser?.id ?? null}
              onClose={() => {
                setActiveSection('feed')
                setActiveChatThread(null)
              }}
            />
          )}
          {activePage === 'profile' && (
            <ProfilePage
              currentProfile={currentProfile}
              viewingProfile={publicProfiles.find((p) => p.id === selectedViewingProfileId) ?? null}
              followedUserIds={followedUserIds}
              onToggleFollowUser={toggleFollowUser}
              isGuest={isGuest}
              onRequireAuth={() => setIsGuestGateOpen(true)}
              onOpenChatWithUser={openChatWithUser}
              posts={feedPosts}
              availableCoins={availableCoins}
              isVerified={isVerified}
              isBusinessMode={isBusinessMode}
              requireVerifiedForRewards={requireVerifiedForRewards}
              onRequireVerifiedForRewardsChange={setRequireVerifiedForRewards}
              isSuperAdmin={isSuperAdmin}
              userId={authUser?.id ?? ''}
              currentStoreConfig={currentStoreConfig}
              onOpenStore={() => {
                setSelectedViewingProfileId(null)
                setActivePage('profile')
                setActiveSection('profile')
                setProfileSettingsSection(undefined)
              }}
              onAvatarUpdate={(newAvatarUrl) => {
                if (authProfile) {
                  setAuthProfile({ ...authProfile, avatarUrl: newAvatarUrl })
                }
                setPublicProfiles((profiles) =>
                  profiles.map((p) => (p.id === authUser?.id ? { ...p, avatarUrl: newAvatarUrl } : p)),
                )
                setFeedPosts((posts) =>
                  posts.map((post) =>
                    post.author.id === authUser?.id
                      ? { ...post, author: { ...post.author, avatar: newAvatarUrl } }
                      : post,
                  ),
                )
              }}
              verifiedSubscription={verifiedSubscription}
              subscriptionHistory={subscriptionHistory}
              codOrders={codOrders.filter((order) => order.merchantId === authUser?.id)}
              marketplaceProducts={marketplaceProducts}
              initialSettingsSection={profileSettingsSection}
              betaUsers={betaUsers}
              coinBalances={{
                ...betaCoinBalances,
                ...(currentProfile ? { [currentProfile.id]: availableCoins } : {}),
              }}
              moderationReports={moderationReports}
              onAdminCoinTopUp={topUpBetaUserCoins}
              onResolveModerationReport={(reportId, action) => {
                const report = moderationReports.find((item) => item.id === reportId)
                setModerationReports((reports) => reports.filter((item) => item.id !== reportId))
                if (!report || action !== 'remove') return
                const commentMatch = /^(.*)-comment-(\d+)$/.exec(report.postId)
                if (commentMatch) {
                  const parentPostId = commentMatch[1]
                  setFeedPosts((posts) => posts.map((post) =>
                    post.id === parentPostId
                      ? { ...post, commentsCount: Math.max(0, post.commentsCount - 1) }
                      : post,
                  ))
                  window.dispatchEvent(new CustomEvent('nextera:moderation-remove', {
                    detail: { reportedCommentId: report.postId },
                  }))
                } else {
                  setFeedPosts((posts) => posts.filter((post) => post.id !== report.postId))
                }
              }}
              onContactStore={openChatThread}
              locale={locale}
              onBuyCoins={(amount) => setAvailableCoins((balance) => balance + amount)}
              onVerifiedSubscribe={subscribeVerifiedBadge}
              onBusinessModeChange={setIsBusinessMode}
              onCodOrder={createCodOrder}
              onOrderStatusChange={updateCodOrderStatus}
              onMarketplaceProductsChange={saveStoreProducts}
              onLogout={() => {
                void supabase.auth.signOut().then(({ error }) => {
                  if (error) {
                    console.error('Unable to sign out from Supabase.', error)
                    recordDiagnostic('failed-action', `Sign-out failed: ${error.message}`)
                  }
                })
              }}
              onCloseSettings={() => {
                if (profileSettingsSection) {
                  setActivePage(settingsReturnPage)
                  setProfileSettingsSection(undefined)
                }
              }}
              onOpenBoost={setBoostPostId}
              onReleaseCoins={(amount) =>
                setAvailableCoins((balance) => balance + amount)
              }
              onSpendCoins={spendCoins}
              onLocaleChange={setLocale}
              onThemeChange={setTheme}
              theme={theme}
            />
          )}
        </div>
      </div>
      {feedRefreshKey > 0 && <span aria-hidden="true" className="view-refresh-indicator" key={feedRefreshKey} />}
      {boostPostId && (
        <BoostModal
          availableCoins={availableCoins}
          initialPostId={boostPostId}
          userId={authUser?.id ?? ''}
          locale={locale}
          theme={theme}
          onBoost={(postId) =>
            setSponsoredPostIds((current) =>
              current.includes(postId) ? current : [...current, postId],
            )
          }
          onClose={() => setBoostPostId(undefined)}
          onRecharge={() => {
            setBoostPostId(undefined)
            navigateToProfile('coins')
          }}
          onSpendCoins={spendCoins}
          posts={feedPosts}
        />
      )}
      {selectedSearchProduct && (
        <div className="fixed inset-x-0 bottom-0 top-28 z-[70] w-full max-w-full overflow-x-clip overflow-y-auto bg-black/55 md:top-16">
          <section
            aria-label={selectedSearchProduct.item.title}
            aria-modal="true"
            className="min-h-full w-full max-w-full overflow-x-clip bg-[var(--app-background)] sm:ml-auto sm:max-w-3xl"
            dir="ltr"
            key={`${selectedSearchProduct.store.config.id}-${selectedSearchProduct.item.id}`}
            role="dialog"
          >
            <ProductStorefrontView
              locale={locale}
              onClose={() => setSelectedSearchProduct(null)}
              isGuest={isGuest}
              onGuestAction={() => setIsGuestGateOpen(true)}
              onContact={(context) => openChatThread(
                selectedSearchProduct.store.config,
                selectedSearchProduct.item,
                context,
              )}
              onOrder={createCodOrder}
              product={selectedSearchProduct.item}
              storeConfig={selectedSearchProduct.store.config}
            />
          </section>
        </div>
      )}
      <nav
        aria-label={headerCopy.nav.mobileNavigation}
        className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-around border-t border-[var(--app-border)] bg-[var(--app-background)]/95 px-3 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
        dir="ltr"
      >
        {mobileNavigation.map(({ icon: Icon, key }) => {
          const label = headerCopy.nav[key]
          const isActive = key === activeSection
          const showBadge = key === 'messages' && unreadConversationsCount > 0
          return (
            <button
              aria-current={isActive ? 'page' : undefined}
              aria-label={label}
              className={`relative grid size-10 shrink-0 place-items-center ${isActive ? 'text-[#3B82F6]' : 'text-[var(--app-muted)]'}`}
              key={key}
              onClick={() => navigateToSection(key)}
              type="button"
            >
              <span className="relative">
                <Icon size={19} />
                {showBadge && (
                  <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                    {unreadConversationsCount > 9 ? '9+' : unreadConversationsCount}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </nav>
      {isNotificationsOpen && (
        <div className="fixed inset-0 z-50 w-full max-w-full overflow-x-clip bg-black/45 backdrop-blur-[2px]" onClick={() => setIsNotificationsOpen(false)}>
          <aside
            aria-labelledby="app-notifications-title"
            aria-modal="true"
            className="absolute inset-y-0 right-0 flex w-full max-w-full flex-col overflow-x-clip border-l border-[var(--app-border)] bg-[var(--app-background)] shadow-2xl sm:max-w-[420px]"
            dir="ltr"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <header className="flex items-center justify-between border-b border-[var(--app-border)] px-5 py-4">
              <div>
                <h2 className="text-lg font-bold" id="app-notifications-title">{headerCopy.nav.notifications}</h2>
                <p className="mt-0.5 text-xs text-[var(--app-muted)]">{headerCopy.notifications.recent}</p>
              </div>
              <button
                aria-label={headerCopy.notifications.close}
                className="grid size-9 place-items-center rounded-full text-[var(--app-muted)] transition hover:bg-[var(--app-surface)] hover:text-[var(--app-text)]"
                onClick={() => setIsNotificationsOpen(false)}
                type="button"
              >
                <X size={18} />
              </button>
            </header>
            <div className="divide-y divide-[var(--app-border)] overflow-y-auto px-5">
              {notificationError && <p className="py-5 text-sm text-rose-300" role="alert">{notificationError}</p>}
              {!notifications.length && !notificationError && (
                <p className="py-10 text-center text-sm text-[var(--app-muted)]">
                  {headerCopy.notifications.empty}
                </p>
              )}
              {notifications.map((notification) => (
                <div className="flex gap-3 py-5" key={notification.id}>
                  <span className={`grid size-10 shrink-0 place-items-center rounded-full bg-[var(--app-surface)] ${notification.isRead ? 'text-[var(--app-muted)]' : 'text-[#3B82F6]'}`}>
                    <Bell size={18} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{notification.title}</p>
                    <p className="mt-1 text-xs leading-5 text-[var(--app-muted)]">{notification.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
      {isGuestGateOpen && (
        <div
          className="fixed inset-0 z-[100] grid w-full max-w-full place-items-center overflow-x-clip bg-black/65 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setIsGuestGateOpen(false)}
        >
          <section
            aria-modal="true"
            className="w-full max-w-md overflow-x-clip rounded-2xl border border-[var(--app-border)] bg-[var(--app-background)] p-4 shadow-2xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
            aria-labelledby="guest-gate-message"
            dir={locale === 'AR' ? 'rtl' : 'ltr'}
            role="dialog"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 text-sm leading-6 text-[var(--app-text)]" id="guest-gate-message">
                {guestGateCopy[locale].message}
              </p>
              <button
                aria-label={guestGateCopy[locale].close}
                className="grid size-9 shrink-0 place-items-center rounded-full text-[var(--app-muted)] hover:bg-[var(--app-surface)]"
                onClick={() => setIsGuestGateOpen(false)}
                type="button"
              >
                <X size={18} />
              </button>
            </div>
            <button
              className="mt-5 min-h-11 w-full rounded-xl bg-[#3B82F6] px-4 text-sm font-semibold text-white transition hover:bg-blue-500"
              onClick={() => {
                setIsGuestGateOpen(false)
                setIsGuest(false)
                setAuthInitialMode('create-account')
                setIsAuthenticated(false)
              }}
              type="button"
            >
              {guestGateCopy[locale].createAccount}
            </button>
          </section>
        </div>
      )}
      {navigationNotice && <div className="fixed bottom-20 left-1/2 z-[90] -translate-x-1/2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-3 text-sm shadow-xl md:bottom-5" role="status">{navigationNotice}</div>}
    </div>
  ) : (
    <AuthPage
      initialMode={authInitialMode}
      locale={locale}
      onEnterApp={(asGuest = false) => {
        setActivePage('feed')
        setIsGuest(asGuest)
        setAuthInitialMode('sign-in')
        setIsAuthenticated(true)
      }}
      onLocaleChange={setLocale}
      onThemeChange={setTheme}
      theme={theme}
    />
  )
}

function AppSidebar({
  activeSection,
  locale,
  onDiscoverTag,
  onNavigate,
  unreadConversationsCount = 0,
}: {
  activeSection: NavigationSection
  locale: Locale
  onDiscoverTag: (tag: string) => void
  onNavigate: (section: NavigationSection) => void
  unreadConversationsCount?: number
}) {
  const copy = getProfileCopy(locale)
  const navigation = [
    { key: 'feed', icon: Home },
    { key: 'explore', icon: Compass },
    { key: 'messages', icon: MessageCircle },
    { key: 'create', icon: PlusCircle },
    { key: 'profile', icon: UserRound },
  ] as const
  const discoverTags = ['#ModeTunisie', '#TechTN', '#Artisanat', '#PromoCOD']

  return (
    <aside className="hidden shrink-0 flex-col justify-between px-6 pt-3 pb-6 md:fixed md:top-16 md:left-0 md:bottom-0 md:flex md:w-60 md:bg-[var(--app-background)]" dir="ltr">
      <nav aria-label={copy.nav.mainNavigation} className="space-y-2">
        {navigation.map(({ icon: Icon, key }) => {
          const label = copy.nav[key]
          const isActive = activeSection === key
          const showBadge = key === 'messages' && unreadConversationsCount > 0
          return (
            <button
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${isActive ? 'bg-[#3B82F6]/12 text-[#3B82F6]' : 'text-[var(--app-muted)] hover:bg-[var(--app-surface)] hover:text-[var(--app-text)]'}`}
              key={key}
              onClick={() => onNavigate(key)}
              type="button"
            >
              <span className="relative">
                <Icon size={19} />
                {showBadge && (
                  <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                    {unreadConversationsCount > 9 ? '9+' : unreadConversationsCount}
                  </span>
                )}
              </span>
              {label}
            </button>
          )
        })}
      </nav>
      <div className="min-w-0 overflow-hidden rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4">
        <p className="text-xs font-semibold tracking-[0.12em] text-[var(--app-muted)]">{copy.nav.discover}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {discoverTags.map((tag) => (
            <button
              className="min-w-0 truncate rounded-lg border border-[var(--app-border)] px-2 py-2 text-left text-[10px] font-semibold text-[var(--app-text)] transition hover:border-[#3B82F6]/50 hover:text-[#3B82F6]"
              key={tag}
              onClick={() => onDiscoverTag(tag)}
              type="button"
            >
              {tag}
            </button>
          ))}
        </div>
      </div>
    </aside>
  )
}

export default App
