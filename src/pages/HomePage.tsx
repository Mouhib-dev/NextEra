import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  BadgeCheck,

  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  MapPin,
  MoreHorizontal,
  Gift,
  Store,
  Repeat2,
  Send,
  ShoppingBag,
  Search,
  Volume2,
  VolumeX,
  X,
  Play,
  Pause,
  Zap,
} from 'lucide-react'
import CreatePostModal from '../components/CreatePostModal'
import SendGiftModal from '../components/SendGiftModal'
import ProductStorefrontView from '../components/store/ProductStorefrontView'
import { buildMarketplaceStores, type MarketplaceStore } from '../data/marketplaceListings'
import { TUNISIAN_WILAYAS, WILAYA_LABELS } from '../data/tunisiaData'
import type { PostItem } from '../data/feedMockData'
import { sanitizeUserInput } from '../utils/sanitizeUserInput'
import type { Locale } from './authContent'
import { useBodyScrollLock } from '../hooks/useBodyScrollLock'
import type { CodOrder, StoreConfig, StoreProduct, Wilaya } from '../types/store'
import { recordDiagnostic } from '../utils/healthMonitor'
import type { PublicProfile } from '../types/profile'
import type { CreatePostDraft } from '../types/feed'
import type { ChatContact } from '../components/UnifiedChatView'

type Theme = 'dark' | 'light'
type HomePageProps = {
  locale: Locale
  theme: Theme
  currentUser: PublicProfile | null
  profiles: PublicProfile[]
  chatContacts: ChatContact[]
  mainTab: 'forYou' | 'following' | 'marketplace'
  isBusinessMode: boolean
  isVerified: boolean
  isGuest: boolean
  isExplore: boolean
  onGuestAction: () => void
  availableCoins: number
  sponsoredPostIds?: string[]
  contentLoading: boolean
  contentError: string
  filterResetKey: number
  marketplaceProducts: StoreProduct[]
  merchantStores: StoreConfig[]
  posts: PostItem[]
  onPostsChange: (update: (posts: PostItem[]) => PostItem[]) => void
  onCreatePost: (draft: CreatePostDraft) => Promise<void>
  followedUserIds: string[]
  onToggleFollowUser: (userId: string) => void
  onNavigateProfile: (settingsSection?: 'preferences' | 'coins' | 'rewards') => void
  onOpenProfile?: (userId: string) => void
  onSpendCoins: (amount: number) => boolean
  onBoostPost: (postId: string) => void
  searchQuery: string
  onClearSearch: () => void
  createPostOpen: boolean
  onCloseCreatePost: () => void
  onOpenCreatePost: () => void
  onOpenStore: () => void
  onCodOrder: (order: CodOrder) => Promise<void> | void
  onContact: (storeConfig: StoreConfig, product: StoreProduct, context: string) => void
}

const copy = {
  EN: { forYou: 'For You', following: 'Following', marketplace: 'Marketplace', create: 'Create Post', reset: 'Reset Filter', feed: 'Feed', explore: 'Explore', profile: 'Profile', settings: 'Settings', likes: 'Likes', comments: 'Comments', repost: 'Repost', tip: 'Tip 1 Coin', sendGift: 'Send Gift', share: 'Share to Chat', boost: 'Boost', sponsored: 'Sponsored', commentPlaceholder: 'Write a comment…', send: 'Send', close: 'Close', product: 'View product', seller: 'Message Seller', buy: 'Buy Now (Cash on Delivery)', name: 'Full name', wilaya: 'Wilaya', city: 'City / Delegation', phone: '8-digit phone number', submitOrder: 'Place COD order', phoneError: 'Enter 8 digits starting with 2, 4, 5 or 9.', orderSuccess: 'Order received. The seller will contact you shortly.', required: 'Complete all order details.', soldOut: 'Out of stock', lowStock: 'Low stock', available: 'In stock', shareTitle: 'Share to Chat', shareTo: 'Choose a conversation', shared: 'Post shared to your chat.', tipSent: '1 Coin sent', video: 'Video', photo: 'Photo', play: 'Play video', pause: 'Pause video', mute: 'Mute video', unmute: 'Unmute video', noPosts: 'No posts match this filter.', stories: 'Stories · 24h', searchShops: 'Search shops and products', ownerEdit: 'Edit caption', ownerDelete: 'Delete post', pin: 'Pin to profile', unpin: 'Unpin from profile', save: 'Save post', unsave: 'Remove from saved', copyLink: 'Copy link', report: 'Report', saved: 'Post saved.', unsaved: 'Post removed from saved.', copied: 'Link copied.', reported: 'Report sent to moderation.', edited: 'Caption updated.', deleted: 'Post deleted.', pinned: 'Post pinned to your profile.', unpinned: 'Post unpinned from your profile.', giftTitle: 'Send a gift', balance: 'Your balance', recharge: 'Recharge your balance', giftSent: 'Gift sent.', size: 'Size', color: 'Color', quantity: 'Quantity', followingEmpty: "You're not following anyone yet", followingNoPosts: 'No posts from followed accounts yet', followPrompt: 'Follow popular Tunisian creators and stores to fill this feed.', suggestedCreators: 'Suggested creators & stores', followAction: 'Follow', featuredStores: 'Featured Tunisian stores', products: 'Products', allWilayas: 'All Wilayas', trendingVideos: 'Trending videos', noProducts: 'No available products match these filters.' },
  FR: { forYou: 'Pour vous', following: 'Abonnements', marketplace: 'Marketplace', create: 'Créer une publication', reset: 'Réinitialiser le filtre', feed: 'Fil', explore: 'Explorer', profile: 'Profil', settings: 'Paramètres', likes: 'J’aime', comments: 'Commentaires', repost: 'Republier', tip: 'Offrir 1 coin', sendGift: 'Envoyer un cadeau', share: 'Partager en message', boost: 'Booster', sponsored: 'Sponsorisé', commentPlaceholder: 'Écrire un commentaire…', send: 'Envoyer', close: 'Fermer', product: 'Voir le produit', seller: 'Contacter le vendeur', buy: 'Acheter (paiement à la livraison)', name: 'Nom complet', wilaya: 'Gouvernorat', city: 'Ville / Délégation', phone: 'Téléphone à 8 chiffres', submitOrder: 'Commander en COD', phoneError: 'Saisissez 8 chiffres commençant par 2, 4, 5 ou 9.', orderSuccess: 'Commande reçue. Le vendeur vous contactera bientôt.', required: 'Renseignez tous les champs.', soldOut: 'Épuisé', lowStock: 'Stock faible', available: 'En stock', shareTitle: 'Partager en message', shareTo: 'Choisir une conversation', shared: 'Publication partagée dans votre conversation.', tipSent: '1 coin envoyé', video: 'Vidéo', photo: 'Photo', play: 'Lire la vidéo', pause: 'Mettre en pause', mute: 'Couper le son', unmute: 'Activer le son', noPosts: 'Aucune publication ne correspond à ce filtre.', stories: 'Stories · 24 h', searchShops: 'Rechercher boutiques et produits', ownerEdit: 'Modifier la légende', ownerDelete: 'Supprimer la publication', pin: 'Épingler au profil', unpin: 'Désépingler du profil', save: 'Enregistrer', unsave: 'Retirer des éléments enregistrés', copyLink: 'Copier le lien', report: 'Signaler', saved: 'Publication enregistrée.', unsaved: 'Publication retirée des éléments enregistrés.', copied: 'Lien copié.', reported: 'Signalement envoyé à la modération.', edited: 'Légende modifiée.', deleted: 'Publication supprimée.', pinned: 'Publication épinglée au profil.', unpinned: 'Publication désépinglée du profil.', giftTitle: 'Envoyer un cadeau', balance: 'Votre solde', recharge: 'Recharger votre solde', giftSent: 'Cadeau envoyé.', size: 'Taille', color: 'Couleur', quantity: 'Quantité', followingEmpty: 'Vous ne suivez encore personne', followingNoPosts: 'Aucune publication des comptes suivis pour le moment', followPrompt: 'Suivez des créateurs et boutiques populaires de Tunisie pour remplir ce fil.', suggestedCreators: 'Créateurs et boutiques suggérés', followAction: 'Suivre', featuredStores: 'Boutiques tunisiennes à la une', products: 'Produits', allWilayas: 'Tous les gouvernorats', trendingVideos: 'Vidéos tendance', noProducts: 'Aucun produit disponible ne correspond à ces filtres.' },
  AR: { forYou: 'لك', following: 'تتابعهم', marketplace: 'السوق', create: 'إنشاء منشور', reset: 'إعادة ضبط التصفية', feed: 'الخلاصة', explore: 'استكشف', profile: 'حسابي', settings: 'الإعدادات', likes: 'إعجاب', comments: 'تعليقات', repost: 'إعادة نشر', tip: 'إهداء عملة', sendGift: 'إرسال هدية', share: 'مشاركة في الدردشة', boost: 'ترويج', sponsored: 'ممول', commentPlaceholder: 'اكتب تعليقًا…', send: 'إرسال', close: 'إغلاق', product: 'عرض المنتج', seller: 'مراسلة البائع', buy: 'اشتر الآن (الدفع عند الاستلام)', name: 'الاسم الكامل', wilaya: 'الولاية', city: 'المدينة / المعتمدية', phone: 'رقم هاتف من ٨ أرقام', submitOrder: 'تأكيد طلب الدفع عند الاستلام', phoneError: 'أدخل ٨ أرقام تبدأ بـ 2 أو 4 أو 5 أو 9.', orderSuccess: 'تم استلام الطلب. سيتواصل معك البائع قريبًا.', required: 'أكمل جميع بيانات الطلب.', soldOut: 'نفد المخزون', lowStock: 'مخزون منخفض', available: 'متوفر', shareTitle: 'المشاركة في الدردشة', shareTo: 'اختر محادثة', shared: 'تمت مشاركة المنشور في محادثتك.', tipSent: 'تم إرسال عملة واحدة', video: 'فيديو', photo: 'صورة', play: 'تشغيل الفيديو', pause: 'إيقاف الفيديو', mute: 'كتم الصوت', unmute: 'تشغيل الصوت', noPosts: 'لا توجد منشورات تطابق هذه التصفية.', stories: 'قصص · ٢٤ ساعة', searchShops: 'ابحث عن المتاجر والمنتجات', ownerEdit: 'تعديل الوصف', ownerDelete: 'حذف المنشور', pin: 'تثبيت في الملف', unpin: 'إلغاء التثبيت', save: 'حفظ المنشور', unsave: 'إزالة من المحفوظات', copyLink: 'نسخ الرابط', report: 'إبلاغ', saved: 'تم حفظ المنشور.', unsaved: 'تمت إزالة المنشور من المحفوظات.', copied: 'تم نسخ الرابط.', reported: 'تم إرسال البلاغ للمراجعة.', edited: 'تم تعديل الوصف.', deleted: 'تم حذف المنشور.', pinned: 'تم تثبيت المنشور في ملفك.', unpinned: 'تم إلغاء تثبيت المنشور.', giftTitle: 'إرسال هدية', balance: 'رصيدك', recharge: 'اشحن رصيدك', giftSent: 'تم إرسال الهدية.', size: 'المقاس', color: 'اللون', quantity: 'الكمية', followingEmpty: 'لا تتابع أي حساب بعد', followingNoPosts: 'لا توجد منشورات من الحسابات التي تتابعها بعد', followPrompt: 'تابع صناع المحتوى والمتاجر التونسية الشهيرة لعرض منشوراتهم هنا.', suggestedCreators: 'حسابات مقترحة', followAction: 'متابعة', featuredStores: 'متاجر تونسية مميزة', products: 'المنتجات', allWilayas: 'كل الولايات', trendingVideos: 'فيديوهات رائجة', noProducts: 'لا توجد منتجات متاحة تطابق هذه الفلاتر.' },
} as const

const emptyCopy = {
  EN: {
    welcomeTitle: 'Welcome to Nextera.',
    welcomeMessage: 'Be the first to share a post or open your store.',
    createFirstPost: 'Create your first post',
    openStore: 'Open your store',
    emptyMarketplaceTitle: 'No stores or products yet.',
    emptyMarketplaceMessage: 'Open your store to add the first product.',
    noCreators: 'No creators to suggest yet.',
    loadError: 'Unable to load Supabase content. Please try again later.',
    loading: 'Loading Supabase content…',
  },
  FR: {
    welcomeTitle: 'Bienvenue sur Nextera.',
    welcomeMessage: 'Soyez le premier à publier ou à ouvrir votre boutique !',
    createFirstPost: 'Publier votre première publication',
    openStore: 'Ouvrir votre boutique',
    emptyMarketplaceTitle: 'Aucune boutique ni aucun produit pour le moment.',
    emptyMarketplaceMessage: 'Ouvrez votre boutique pour ajouter le premier produit.',
    noCreators: 'Aucun créateur à suggérer pour le moment.',
    loadError: 'Impossible de charger le contenu Supabase. Réessayez plus tard.',
    loading: 'Chargement du contenu Supabase…',
  },
  AR: {
    welcomeTitle: 'مرحبًا بك في نكستيرا.',
    welcomeMessage: 'كن أول من ينشر أو يفتح متجرًا!',
    createFirstPost: 'أنشئ أول منشور',
    openStore: 'افتح متجرك',
    emptyMarketplaceTitle: 'لا توجد متاجر أو منتجات بعد.',
    emptyMarketplaceMessage: 'افتح متجرك لإضافة أول منتج.',
    noCreators: 'لا يوجد صناع محتوى لاقتراحهم بعد.',
    loadError: 'تعذر تحميل محتوى Supabase. حاول مرة أخرى لاحقًا.',
    loading: 'جارٍ تحميل محتوى Supabase…',
  },
} as const

const formatTime = (time: number) => `${Math.floor(time / 60).toString().padStart(2, '0')}:${Math.floor(time % 60).toString().padStart(2, '0')}`

function HomePage({
  locale,
  theme,
  currentUser,
  profiles,
  chatContacts,
  mainTab,
  isBusinessMode,
  isVerified,
  isGuest,
  isExplore,
  onGuestAction,
  availableCoins,
  sponsoredPostIds = [],
  contentLoading,
  contentError,
  filterResetKey,
  marketplaceProducts,
  merchantStores,
  posts,
  onPostsChange,
  onCreatePost,
  followedUserIds,
  onToggleFollowUser,
  onNavigateProfile,
  onOpenProfile,
  onSpendCoins,
  onBoostPost,
  searchQuery,
  onClearSearch,
  createPostOpen,
  onCloseCreatePost,
  onOpenCreatePost,
  onOpenStore,
  onCodOrder,
  onContact,
}: HomePageProps) {
  const setPosts = onPostsChange
  const [tagState, setTagState] = useState({ filterResetKey, tag: '' })
  const activeTag = tagState.filterResetKey === filterResetKey ? tagState.tag : ''
  const setActiveTag = (tag: string) => setTagState({ filterResetKey, tag })
  const [marketplaceWilaya, setMarketplaceWilaya] = useState<Wilaya | ''>('')
  const [marketplaceSearch, setMarketplaceSearch] = useState('')
  const hashtagCounts = useMemo(() => posts.reduce<Record<string, number>>((counts, post) => {
    for (const hashtag of post.hashtags) counts[hashtag] = (counts[hashtag] ?? 0) + 1
    return counts
  }, {}), [posts])
  const trendingTags = useMemo(
    () => Object.entries(hashtagCounts)
      .sort(([, left], [, right]) => right - left)
      .slice(0, 12)
      .map(([tag]) => tag),
    [hashtagCounts],
  )
  const [commentsPost, setCommentsPost] = useState<PostItem | null>(null)
  const [product, setProduct] = useState<{
    item: StoreProduct
    storeConfig: StoreConfig
  } | null>(null)
  const [sharePost, setSharePost] = useState<PostItem | null>(null)
  const [giftPost, setGiftPost] = useState<PostItem | null>(null)
  const [editingPost, setEditingPost] = useState<PostItem | null>(null)
  const [editCaption, setEditCaption] = useState('')
  const [savedPostIds, setSavedPostIds] = useState<string[]>([])
  const [moderationAlerts, setModerationAlerts] = useState<{ postId: string; createdAt: string }[]>([])
  const [pinnedPostIds, setPinnedPostIds] = useState<string[]>([])
  const [selectedStory, setSelectedStory] = useState<PostItem | null>(null)
  const [notice, setNotice] = useState('')
  const [comments, setComments] = useState<Record<string, { text: string; isCurrentUser: boolean }[]>>({})
  const [commentInput, setCommentInput] = useState('')
  const text = copy[locale]
  const requireAccount = () => {
    if (!isGuest) return true
    recordDiagnostic('failed-action', 'Blocked feed action: sign-in is required.', 'info')
    onGuestAction()
    return false
  }
  const isAnyModalOpen = Boolean(createPostOpen || commentsPost || product || sharePost || giftPost || editingPost || selectedStory)
  useBodyScrollLock(isAnyModalOpen)
  const postsWithCurrentBadge = posts.map((post) =>
    post.author.id === currentUser?.id
      ? {
          ...post,
          author: {
            ...post.author,
            isVerified,
            isBusinessMode,
          },
        }
      : post,
  )
  const marketplaceStores: MarketplaceStore[] = buildMarketplaceStores(merchantStores, profiles)
  const suggestedCreators = profiles.filter((profile) => profile.id !== currentUser?.id)
  const currentUserName = currentUser?.fullName ?? ''
  const matchesMarketplaceSearch = (value: string) =>
    [marketplaceSearch, searchQuery].every((query) => !query.trim() || value.toLowerCase().includes(query.trim().toLowerCase()))
  const matchingMarketplaceStores = marketplaceStores.filter((store) => {
    const wilayaLabel = WILAYA_LABELS[locale][TUNISIAN_WILAYAS.indexOf(store.wilaya)]
    const searchable = `${store.config.storeName} ${wilayaLabel} ${store.config.products.map((item) => `${item.title} ${item.description}`).join(' ')}`
    return (!marketplaceWilaya || store.wilaya === marketplaceWilaya) &&
      store.config.products.some((item) => item.stock > 0) &&
      matchesMarketplaceSearch(searchable)
  })
  const matchingMarketplaceProducts = marketplaceStores.flatMap((store) =>
    store.config.products
      .filter((item) => item.stock > 0)
      .map((item) => ({ item, store })),
  ).filter(({ item, store }) => {
    const wilayaLabel = WILAYA_LABELS[locale][TUNISIAN_WILAYAS.indexOf(store.wilaya)]
    const searchable = `${store.config.storeName} ${wilayaLabel} ${item.title} ${item.description}`
    return (!marketplaceWilaya || store.wilaya === marketplaceWilaya) &&
      matchesMarketplaceSearch(searchable)
  })
  const followedPosts = postsWithCurrentBadge.filter((post) => followedUserIds.includes(post.author.id))
  const filteredPosts = postsWithCurrentBadge.filter((post) => {
    const matchesTag = !activeTag || post.caption.toLowerCase().includes(activeTag.toLowerCase()) || post.hashtags.some((tag) => tag.toLowerCase() === activeTag.toLowerCase())
    const matchesFollowing = mainTab !== 'following' || followedUserIds.includes(post.author.id)
    const searchable = `${post.author.name} ${post.author.handle} ${post.caption} ${post.hashtags.join(' ')}`.toLowerCase()
    const matchesSearch = !searchQuery.trim() || searchable.includes(searchQuery.trim().toLowerCase())
    return matchesTag && matchesFollowing && matchesSearch
  })
  const orderedFeedPosts = [...filteredPosts].sort(
    (a, b) => Number(pinnedPostIds.includes(b.id)) - Number(pinnedPostIds.includes(a.id)),
  )
  const isForYouFeed = mainTab === 'forYou' && !isExplore
  const promotionCandidates = isForYouFeed
    ? [
        ...orderedFeedPosts.filter((post) => sponsoredPostIds.includes(post.id)),
        ...orderedFeedPosts.filter((post) => post.isSponsored),
        ...orderedFeedPosts.filter((post) => post.author.isBusinessMode && post.taggedProduct),
        ...orderedFeedPosts.filter((post) => post.taggedProduct),
      ].filter((post, index, candidates) =>
        candidates.findIndex((candidate) => candidate.id === post.id) === index,
      )
    : []
  const promotedPostIds = new Set(promotionCandidates.map((post) => post.id))
  const organicFeedPosts = isForYouFeed
    ? orderedFeedPosts.filter((post) => !promotedPostIds.has(post.id))
    : orderedFeedPosts
  const feedDisplayItems: { key: string; post: PostItem; isSponsored: boolean }[] = []
  if (!isForYouFeed || promotionCandidates.length === 0 || organicFeedPosts.length < 3) {
    feedDisplayItems.push(
      ...orderedFeedPosts.map((post) => ({
        key: post.id,
        post,
        isSponsored: post.isSponsored || sponsoredPostIds.includes(post.id),
      })),
    )
  } else {
    let organicIndex = 0
    let sponsoredIndex = 0
    while (organicIndex < organicFeedPosts.length) {
      const interval = sponsoredIndex % 2 === 0 ? 3 : 4
      const organicGroup = organicFeedPosts.slice(organicIndex, organicIndex + interval)
      feedDisplayItems.push(
        ...organicGroup.map((post) => ({ key: post.id, post, isSponsored: false })),
      )
      organicIndex += organicGroup.length
      if (organicGroup.length < 3) continue

      const promotedPost = promotionCandidates[sponsoredIndex % promotionCandidates.length]
      feedDisplayItems.push({
        key: `sponsored:${promotedPost.id}:${sponsoredIndex}`,
        post: { ...promotedPost, isSponsored: true },
        isSponsored: true,
      })
      sponsoredIndex += 1
    }
  }
  useEffect(() => {
    if (filteredPosts.length === 0) {
      recordDiagnostic('failed-action', 'Empty state: no posts match the current feed filters.', 'info')
    }
  }, [activeTag, filteredPosts.length, mainTab, searchQuery])
  const stories = (mainTab === 'following' ? followedPosts : postsWithCurrentBadge)
    .filter((post, index, list) =>
      !isExplore &&
      mainTab !== 'marketplace' &&
      list.findIndex((candidate) => candidate.author.id === post.author.id) === index,
    )

  const updatePost = (postId: string, update: (post: PostItem) => PostItem) => {
    onPostsChange((current) => current.map((post) => post.id === postId ? update(post) : post))
  }
  const showNotice = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 2600)
  }
  const toggleLike = (post: PostItem) => updatePost(post.id, (item) => ({ ...item, isLiked: !item.isLiked, likesCount: Math.max(0, item.likesCount + (item.isLiked ? -1 : 1)) }))
  const toggleRepost = (post: PostItem) => updatePost(post.id, (item) => ({ ...item, isReposted: !item.isReposted, repostsCount: Math.max(0, item.repostsCount + (item.isReposted ? -1 : 1)), repostedBy: item.isReposted ? undefined : currentUserName }))
  const sendGift = (coins: number) => {
    if (!requireAccount()) return
    if (!onSpendCoins(coins)) {
      showNotice(`${text.balance}: ${availableCoins} Coins`)
      return
    }
    setGiftPost(null)
    showNotice(text.giftSent)
  }
  const addComment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!requireAccount()) return
    const safeText = sanitizeUserInput(commentInput.trim(), 500)
    if (!safeText || !commentsPost) {
      recordDiagnostic('failed-action', 'Comment validation failed: enter a comment before sending.')
      return
    }
    setComments((current) => ({
      ...current,
      [commentsPost.id]: [...(current[commentsPost.id] ?? []), { text: safeText, isCurrentUser: true }],
    }))
    updatePost(commentsPost.id, (post) => ({ ...post, commentsCount: post.commentsCount + 1 }))
    setCommentInput('')
  }
  const reportComment = (postId: string, commentIndex: number) => {
    if (!requireAccount()) return
    const alert = {
      postId: `${postId}-comment-${commentIndex + 1}`,
      createdAt: new Date().toISOString(),
    }
    setModerationAlerts((current) => [...current, alert])
    window.dispatchEvent(new CustomEvent('nextera:moderation-alert', { detail: alert }))
    showNotice(text.reported)
  }
  useEffect(() => {
    const removeReportedComment = (event: Event) => {
      const { reportedCommentId } = (event as CustomEvent<{
        reportedCommentId?: string
      }>).detail ?? {}
      const match = reportedCommentId
        ? /^(.*)-comment-(\d+)$/.exec(reportedCommentId)
        : null
      if (!match) return
      const [, postId, commentNumber] = match
      const commentIndex = Number(commentNumber) - 1
      setComments((current) => ({
        ...current,
        [postId]: (current[postId] ?? []).filter((_, index) => index !== commentIndex),
      }))
    }
    window.addEventListener('nextera:moderation-remove', removeReportedComment)
    return () => window.removeEventListener('nextera:moderation-remove', removeReportedComment)
  }, [])
  const createPost = async (draft: CreatePostDraft) => {
    if (!requireAccount()) return
    await onCreatePost(draft)
    setActiveTag('')
    showNotice(locale === 'FR' ? 'Publication ajoutée au fil.' : locale === 'AR' ? 'تمت إضافة المنشور إلى الخلاصة.' : 'Post added to your feed.')
  }
  const openStoreProduct = (item: StoreProduct, storeConfig: StoreConfig) => {
    setProduct({ item, storeConfig })
  }
  const openProduct = (post: PostItem) => {
    const store = marketplaceStores.find((candidate) => candidate.config.merchantId === post.author.id)
    const item = store?.config.products.find((candidate) => candidate.id === post.taggedProduct?.id)
    if (store && item) openStoreProduct(item, store.config)
  }
  const copyPostLink = async (postId: string) => {
    try {
      const link = new URL(window.location.href)
      link.hash = `post-${postId}`
      await navigator.clipboard.writeText(link.toString())
      showNotice(text.copied)
    } catch {
      showNotice(locale === 'FR' ? 'Impossible de copier le lien.' : locale === 'AR' ? 'تعذّر نسخ الرابط.' : 'Unable to copy the link.')
    }
  }

  return (
    <div className="app-shell min-h-[calc(100dvh-7rem)] min-w-0 w-full max-w-full overflow-x-clip bg-[var(--app-background)] text-[var(--app-text)] md:min-h-[calc(100dvh-4rem)]" data-moderation-alert-count={moderationAlerts.length} data-theme={theme} dir="ltr" lang={locale.toLowerCase()}>
      <main className="min-w-0 w-full max-w-full overflow-x-clip flex-1 px-0 pb-24 lg:px-8 lg:pb-10" id="feed" dir="ltr">
        <div className="mx-auto min-w-0 w-full max-w-[680px] overflow-x-clip">
          {isExplore ? (
            <section aria-label={text.explore} className="min-w-0 w-full max-w-full overflow-x-clip">
              <div className="border-b border-[var(--app-border)] px-4 py-4 sm:px-0">
                <h1 className="text-lg font-bold">{text.trendingVideos}</h1>
                <div aria-label={text.explore} className="no-scrollbar mt-4 flex min-w-0 gap-2 overflow-x-auto pb-1">
                  {trendingTags.map((tag) => (
                    <button
                      aria-pressed={activeTag === tag || searchQuery.trim() === tag}
                      className={`shrink-0 rounded-full border px-3 py-2 text-xs font-semibold transition ${activeTag === tag || searchQuery.trim() === tag ? 'border-[#3B82F6] bg-[#3B82F6]/10 text-[#3B82F6]' : 'border-[var(--app-border)] text-[var(--app-muted)] hover:border-[#3B82F6]/50 hover:text-[#3B82F6]'}`}
                      key={tag}
                      onClick={() => {
                        const selected = activeTag === tag || searchQuery.trim() === tag
                        setActiveTag(selected ? '' : tag)
                        onClearSearch()
                      }}
                      type="button"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
                {(activeTag || trendingTags.includes(searchQuery.trim())) && (
                  <button className="mt-3 rounded-full border border-[#3B82F6]/40 px-3 py-1.5 text-xs font-semibold text-[#3B82F6]" onClick={() => { setActiveTag(''); onClearSearch() }} type="button">
                    {text.reset} · {activeTag || searchQuery.trim()} <X className="ml-1 inline" size={13} />
                  </button>
                )}
              </div>
              <section aria-label={text.trendingVideos} className="min-w-0 w-full max-w-full overflow-x-clip divide-y divide-[var(--app-border)]">
                {[...filteredPosts]
                  .filter((post) => post.mediaType === 'video')
                  .sort((left, right) =>
                    (right.likesCount + right.commentsCount + (right.viewsCount ?? 0)) -
                    (left.likesCount + left.commentsCount + (left.viewsCount ?? 0)),
                  )
                  .map((post) => <PostCard key={post.id} post={post} text={text} isSponsored={post.isSponsored || sponsoredPostIds.includes(post.id)} isOwner={post.author.id === currentUser?.id} isSaved={savedPostIds.includes(post.id)} isPinned={pinnedPostIds.includes(post.id)} onLike={() => { if (requireAccount()) toggleLike(post) }} onComment={() => { if (requireAccount()) { setCommentsPost(post); setCommentInput('') } }} onRepost={() => { if (requireAccount()) toggleRepost(post) }} onGift={() => { if (requireAccount()) setGiftPost(post) }} onShare={() => { if (requireAccount()) setSharePost(post) }} onBoost={() => { if (requireAccount()) onBoostPost(post.id) }} onTag={(tag) => setActiveTag(tag)} onProduct={() => openProduct(post)} onEdit={() => { if (requireAccount()) { setEditingPost(post); setEditCaption(post.caption) } }} onDelete={() => { if (!requireAccount()) return; setPosts((current) => current.filter((item) => item.id !== post.id)); showNotice(text.deleted) }} onPin={() => { if (!requireAccount()) return; const isCurrentlyPinned = pinnedPostIds.includes(post.id); setPinnedPostIds((current) => current.includes(post.id) ? current.filter((id) => id !== post.id) : [post.id, ...current]); showNotice(isCurrentlyPinned ? text.unpinned : text.pinned) }} onSave={() => { if (!requireAccount()) return; const isCurrentlySaved = savedPostIds.includes(post.id); setSavedPostIds((current) => current.includes(post.id) ? current.filter((id) => id !== post.id) : [...current, post.id]); showNotice(isCurrentlySaved ? text.unsaved : text.saved) }} onCopy={() => { if (requireAccount()) void copyPostLink(post.id) }} onReport={() => { if (!requireAccount()) return; const alert = { postId: post.id, createdAt: new Date().toISOString() }; setModerationAlerts((current) => [...current, alert]); window.dispatchEvent(new CustomEvent('nextera:moderation-alert', { detail: alert })); console.info('Moderation report queued', alert); showNotice(text.reported) }} />)}
                {!filteredPosts.some((post) => post.mediaType === 'video') && <p className="px-5 py-16 text-center text-sm text-[var(--app-muted)]">{text.noPosts}</p>}
              </section>
            </section>
          ) : mainTab === 'marketplace' ? (
            <section aria-label={text.marketplace} className="min-w-0 w-full max-w-full overflow-x-clip p-3 sm:px-0 sm:py-4">
              <div className="flex min-w-0 flex-col gap-3 sm:flex-row">
                <label className="relative min-w-0 flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--app-muted)]" size={16} />
                  <input
                    aria-label={text.searchShops}
                    className="min-h-11 w-full min-w-0 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] pl-9 pr-3 text-sm outline-none focus:border-[#3B82F6]"
                    onChange={(event) => setMarketplaceSearch(sanitizeUserInput(event.target.value, 120))}
                    placeholder={text.searchShops}
                    value={marketplaceSearch}
                  />
                </label>
                <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 sm:max-w-56">
                  <MapPin className="shrink-0 text-[var(--app-muted)]" size={16} />
                  <select
                    aria-label={text.wilaya}
                    className="min-h-11 min-w-0 flex-1 bg-transparent text-sm outline-none"
                    onChange={(event) => setMarketplaceWilaya(
                      TUNISIAN_WILAYAS.find((wilaya) => wilaya === event.target.value) ?? '',
                    )}
                    value={marketplaceWilaya}
                  >
                    <option value="">{text.allWilayas}</option>
                    {TUNISIAN_WILAYAS.map((wilaya, index) => (
                      <option key={wilaya} value={wilaya}>{WILAYA_LABELS[locale][index]}</option>
                    ))}
                  </select>
                </label>
              </div>
              {contentError && <p className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/5 p-4 text-sm text-rose-300" role="alert">{emptyCopy[locale].loadError}</p>}
              {contentLoading && marketplaceStores.length === 0 && <p aria-live="polite" className="py-8 text-center text-sm text-[var(--app-muted)]">{emptyCopy[locale].loading}</p>}
              {!contentLoading && !contentError && marketplaceStores.length === 0 && (
                <section className="mt-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 sm:p-6">
                  <h2 className="text-base font-bold">{emptyCopy[locale].emptyMarketplaceTitle}</h2>
                  <p className="mt-2 text-sm leading-6 text-[var(--app-muted)]">{emptyCopy[locale].emptyMarketplaceMessage}</p>
                  <button className="mt-4 min-h-11 rounded-lg bg-[#3B82F6] px-4 text-sm font-semibold text-white" onClick={onOpenStore} type="button">{emptyCopy[locale].openStore}</button>
                </section>
              )}
              <h2 className="mt-6 text-base font-bold">{text.featuredStores}</h2>
              <div className="mt-3 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
                {matchingMarketplaceStores.map((store) => {
                  const featuredProduct = store.config.products.find((item) => item.stock > 0)
                  return (
                    <button
                      className="flex min-w-0 items-center gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3 text-left transition hover:border-[#3B82F6]/60"
                      key={store.config.id}
                      onClick={() => featuredProduct && openStoreProduct(featuredProduct, store.config)}
                      type="button"
                    >
                      <img alt="" className="size-12 shrink-0 rounded-full object-cover" src={store.avatar} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{store.config.storeName}</span>
                        <span className="mt-1 flex min-w-0 items-center gap-1 text-xs text-[var(--app-muted)]">
                          <MapPin className="shrink-0" size={12} />
                          <span className="truncate">{WILAYA_LABELS[locale][TUNISIAN_WILAYAS.indexOf(store.wilaya)]}</span>
                        </span>
                      </span>
                      <Store className="shrink-0 text-[#3B82F6]" size={17} />
                    </button>
                  )
                })}
              </div>
              <h2 className="mt-7 text-base font-bold">{text.products}</h2>
              <div className="mt-3 grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3">
                {matchingMarketplaceProducts.map(({ item, store }) => (
                  <button
                    className="min-w-0 overflow-hidden rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] text-left transition hover:border-[#3B82F6]/60"
                    key={`${store.config.id}-${item.id}`}
                    onClick={() => openStoreProduct(item, store.config)}
                    type="button"
                  >
                    <img alt="" className="aspect-square w-full object-cover" loading="lazy" src={item.media[0]?.url ?? store.avatar} />
                    <span className="block min-w-0 p-3">
                      <span className="block truncate text-xs text-[var(--app-muted)]">{store.config.storeName}</span>
                      <span className="mt-1 block truncate text-sm font-semibold">{item.title}</span>
                      <span className="mt-1 block text-xs font-bold">{item.price.toFixed(3)} TND</span>
                    </span>
                  </button>
                ))}
              </div>
              {!contentLoading && marketplaceStores.length > 0 && !matchingMarketplaceProducts.length && <p className="py-12 text-center text-sm text-[var(--app-muted)]">{text.noProducts}</p>}
            </section>
          ) : mainTab === 'following' && followedUserIds.length === 0 ? (
            <section aria-labelledby="following-empty-title" className="m-3 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 sm:m-0 sm:mt-4 sm:p-6">
              <h1 className="text-lg font-bold" id="following-empty-title">{text.followingEmpty}</h1>
              <p className="mt-2 text-sm leading-6 text-[var(--app-muted)]">{text.followPrompt}</p>
              <h2 className="mt-5 text-sm font-semibold">{text.suggestedCreators}</h2>
              <div className="mt-3 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
                {suggestedCreators
                  .filter((creator) => !followedUserIds.includes(creator.id))
                  .map((creator) => (
                    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-background)] p-3" key={creator.id}>
                      <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => onOpenProfile?.(creator.id)} type="button">
                        <img alt="" className="size-10 shrink-0 rounded-full object-cover" src={creator.avatarUrl} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{creator.fullName || creator.username}</span>
                          <span className="block truncate text-xs text-[var(--app-muted)]">@{creator.username}</span>
                        </span>
                      </button>
                      <button
                        className="min-h-9 shrink-0 rounded-lg bg-[#3B82F6] px-3 text-xs font-semibold text-white transition hover:bg-blue-500"
                        onClick={() => onToggleFollowUser(creator.id)}
                        type="button"
                      >
                        {text.followAction}
                      </button>
                    </div>
                  ))}
                {!suggestedCreators.length && <p className="text-sm text-[var(--app-muted)]">{emptyCopy[locale].noCreators}</p>}
              </div>
            </section>
          ) : (
            <>
              {activeTag && <div className="border-b border-[var(--app-border)] px-4 py-3 sm:px-0"><button className="rounded-full border border-[#3B82F6]/40 px-3 py-1.5 text-xs font-semibold text-[#3B82F6]" onClick={() => setActiveTag('')} type="button">{text.reset} · {activeTag} <X className="ml-1 inline" size={13} /></button></div>}
              {mainTab === 'following' && followedUserIds.length > 0 && (
                <section aria-label="Followed accounts" className="min-w-0 w-full max-w-full border-b border-[var(--app-border)] px-4 py-4 sm:px-0">
                  <h2 className="mb-3 text-xs font-semibold text-[var(--app-muted)]">{text.following}</h2>
                  <div className="no-scrollbar flex min-w-0 w-full max-w-full gap-4 overflow-x-auto pb-1">
                    {profiles
                      .filter((profile) => followedUserIds.includes(profile.id))
                      .map((followedUser) => (
                        <button
                          className="flex shrink-0 flex-col items-center gap-2"
                          key={followedUser.id}
                          onClick={() => onOpenProfile?.(followedUser.id)}
                          type="button"
                        >
                          <span className="rounded-full bg-gradient-to-tr from-[#3B82F6] to-sky-300 p-[2px]">
                            <img alt="" className="size-14 rounded-full border-2 border-[var(--app-background)] object-cover" src={followedUser.avatarUrl} />
                          </span>
                          <span className="max-w-16 truncate text-[11px] text-[var(--app-muted)]">{followedUser.fullName.split(' ')[0] || followedUser.username}</span>
                        </button>
                      ))}
                  </div>
                </section>
              )}
              {stories.length > 0 && mainTab !== 'following' && <section aria-label={text.stories} className="min-w-0 w-full max-w-full border-b border-[var(--app-border)] px-4 py-4 sm:px-0">
                <h2 className="mb-3 text-xs font-semibold text-[var(--app-muted)]">{text.stories}</h2>
                <div className="no-scrollbar flex min-w-0 w-full max-w-full gap-4 overflow-x-auto pb-1">
                  {stories.map((story) => <button className="flex shrink-0 flex-col items-center gap-2" key={story.id} onClick={() => setSelectedStory(story)} type="button"><span className="rounded-full bg-gradient-to-tr from-[#3B82F6] to-sky-300 p-[2px]"><img alt="" className="size-14 rounded-full border-2 border-[var(--app-background)] object-cover" src={story.author.avatar} /></span><span className="max-w-16 truncate text-[11px] text-[var(--app-muted)]">{story.author.name.split(' ')[0]}</span></button>)}
                </div>
              </section>}
              {contentError && <p className="m-3 rounded-xl border border-rose-400/30 bg-rose-400/5 p-4 text-sm text-rose-300 sm:m-0 sm:mt-4" role="alert">{emptyCopy[locale].loadError}</p>}
              {contentLoading && posts.length === 0 && <p aria-live="polite" className="px-5 py-16 text-center text-sm text-[var(--app-muted)]">{emptyCopy[locale].loading}</p>}
              {!contentLoading && !contentError && posts.length === 0 && (
                <section className="m-3 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 sm:m-0 sm:mt-4 sm:p-6">
                  <h1 className="text-lg font-bold">{emptyCopy[locale].welcomeTitle}</h1>
                  <p className="mt-2 text-sm leading-6 text-[var(--app-muted)]">{emptyCopy[locale].welcomeMessage}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button className="min-h-11 rounded-lg bg-[#3B82F6] px-4 text-sm font-semibold text-white" onClick={onOpenCreatePost} type="button">{emptyCopy[locale].createFirstPost}</button>
                    <button className="min-h-11 rounded-lg border border-[var(--app-border)] px-4 text-sm font-semibold" onClick={onOpenStore} type="button">{emptyCopy[locale].openStore}</button>
                  </div>
                </section>
              )}
              <section aria-label={text.feed} className="min-w-0 w-full max-w-full overflow-x-clip divide-y divide-[var(--app-border)]">
                {feedDisplayItems.map(({ key, post, isSponsored }) => <PostCard key={key} post={post} text={text} isSponsored={isSponsored} isOwner={post.author.id === currentUser?.id} isSaved={savedPostIds.includes(post.id)} isPinned={pinnedPostIds.includes(post.id)} onLike={() => { if (requireAccount()) toggleLike(post) }} onComment={() => { if (requireAccount()) { setCommentsPost(post); setCommentInput('') } }} onRepost={() => { if (requireAccount()) toggleRepost(post) }} onGift={() => { if (requireAccount()) setGiftPost(post) }} onShare={() => { if (requireAccount()) setSharePost(post) }} onBoost={() => { if (requireAccount()) onBoostPost(post.id) }} onTag={(tag) => setActiveTag(tag)} onProduct={() => openProduct(post)} onEdit={() => { if (requireAccount()) { setEditingPost(post); setEditCaption(post.caption) } }} onDelete={() => { if (!requireAccount()) return; setPosts((current) => current.filter((item) => item.id !== post.id)); showNotice(text.deleted) }} onPin={() => { if (!requireAccount()) return; const isCurrentlyPinned = pinnedPostIds.includes(post.id); setPinnedPostIds((current) => current.includes(post.id) ? current.filter((id) => id !== post.id) : [post.id, ...current]); showNotice(isCurrentlyPinned ? text.unpinned : text.pinned) }} onSave={() => { if (!requireAccount()) return; const isCurrentlySaved = savedPostIds.includes(post.id); setSavedPostIds((current) => current.includes(post.id) ? current.filter((id) => id !== post.id) : [...current, post.id]); showNotice(isCurrentlySaved ? text.unsaved : text.saved) }} onCopy={() => { if (requireAccount()) void copyPostLink(post.id) }} onReport={() => { if (!requireAccount()) return; const alert = { postId: post.id, createdAt: new Date().toISOString() }; setModerationAlerts((current) => [...current, alert]); window.dispatchEvent(new CustomEvent('nextera:moderation-alert', { detail: alert })); console.info('Moderation report queued', alert); showNotice(text.reported) }} />)}
                {filteredPosts.length === 0 && <p className="px-5 py-16 text-center text-sm text-[var(--app-muted)]">{text.noPosts}</p>}
              </section>
            </>
          )}
        </div>
      </main>
      {notice && <div className="fixed bottom-20 left-1/2 z-[90] -translate-x-1/2 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-3 text-sm shadow-xl" role="status">{notice}</div>}
      {createPostOpen && <CreatePostModal hashtagCounts={hashtagCounts} isBusinessMode={isBusinessMode} locale={locale} products={marketplaceProducts} onClose={onCloseCreatePost} onCreate={createPost} />}
      {giftPost && <SendGiftModal availableCoins={availableCoins} locale={locale} onClose={() => setGiftPost(null)} onRecharge={() => { setGiftPost(null); onNavigateProfile('coins') }} onSend={sendGift} />}
      {selectedStory && <div className="fixed inset-0 z-[70] grid w-full max-w-full place-items-center overflow-x-clip bg-black p-3 sm:p-6" onClick={() => setSelectedStory(null)}><section aria-label={text.stories} aria-modal="true" className="relative my-auto h-[min(90dvh,780px)] w-full max-w-[430px] overflow-hidden rounded-2xl bg-black" onClick={(event) => event.stopPropagation()} role="dialog"><img alt="" className="absolute inset-0 size-full object-cover" src={selectedStory.mediaUrls[0]} /><div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/50" /><div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2 text-white"><span className="flex min-w-0 items-center gap-2"><img alt="" className="size-9 shrink-0 rounded-full object-cover" src={selectedStory.author.avatar} /><span className="truncate">{selectedStory.author.name} · 22h</span></span><button aria-label={text.close} className="shrink-0" onClick={() => setSelectedStory(null)} type="button"><X size={20} /></button></div><p className="absolute bottom-8 left-4 right-4 text-center text-sm text-white">{selectedStory.caption}</p></section></div>}
      {editingPost && <div className="fixed inset-0 z-[70] grid w-full max-w-full place-items-center overflow-x-clip overflow-y-auto bg-black/65 p-3 sm:p-6" onClick={() => setEditingPost(null)}><section aria-labelledby="edit-caption-title" aria-modal="true" className="my-auto max-h-[90dvh] w-full max-w-lg overflow-x-clip overflow-y-auto rounded-2xl border border-[var(--app-border)] bg-[var(--app-background)] p-3 shadow-2xl sm:p-6" onClick={(event) => event.stopPropagation()} role="dialog"><h2 className="text-lg font-bold" id="edit-caption-title">{text.ownerEdit}</h2><textarea className="mt-4 min-h-32 w-full min-w-0 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] p-3 text-sm" dir="auto" maxLength={2000} onChange={(event) => setEditCaption(sanitizeUserInput(event.target.value, 2000))} value={editCaption} /><div className="mt-4 flex flex-wrap justify-end gap-2"><button className="min-h-10 rounded-lg border border-[var(--app-border)] px-4 text-sm" onClick={() => setEditingPost(null)} type="button">{text.close}</button><button className="min-h-10 rounded-lg bg-[#3B82F6] px-4 text-sm font-semibold text-white" onClick={() => { const caption = sanitizeUserInput(editCaption.trim()); if (!caption) return; updatePost(editingPost.id, (post) => ({ ...post, caption, hashtags: Array.from(new Set(caption.match(/#[\p{L}\p{N}_]+/gu) ?? [])) })); setEditingPost(null); showNotice(text.edited) }} type="button">{text.ownerEdit}</button></div></section></div>}
      {commentsPost && (
        <div
          className="fixed inset-0 z-50 w-full max-w-full overflow-x-clip bg-black/55"
          onClick={() => setCommentsPost(null)}
        >
          <aside
            aria-label={text.comments}
            aria-modal="true"
            className="absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col overflow-x-clip border-l border-[var(--app-border)] bg-[var(--app-background)]"
            dir="ltr"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <header className="flex min-w-0 items-center justify-between gap-2 border-b border-[var(--app-border)] px-3 py-4 sm:px-5">
              <h2 className="min-w-0 truncate font-bold">{text.comments} · {commentsPost.commentsCount}</h2>
              <button aria-label={text.close} className="shrink-0" onClick={() => setCommentsPost(null)} type="button">
                <X size={19} />
              </button>
            </header>
            <div className="min-w-0 flex-1 space-y-4 overflow-y-auto p-3 sm:p-5">
              {(comments[commentsPost.id] ?? []).map((comment, index) => (
                <div className="rounded-lg bg-[var(--app-surface)] p-3 text-sm" dir="auto" key={`${commentsPost.id}-${index}`}>
                  {comment.isCurrentUser && (
                    <p className="mb-1 flex items-center gap-1 font-semibold">
                      {currentUserName}
                      {isVerified && <BadgeCheck className="text-[#3B82F6]" fill="currentColor" size={14} />}
                    </p>
                  )}
                  <p className="break-words">{comment.text}</p>
                  <button
                    aria-label={`${text.report} ${index + 1}`}
                    className="mt-2 text-xs font-semibold text-[var(--app-muted)] hover:text-[#3B82F6]"
                    onClick={() => reportComment(commentsPost.id, index)}
                    type="button"
                  >
                    {text.report}
                  </button>
                </div>
              ))}
            </div>
            <form className="flex min-w-0 flex-wrap gap-2 border-t border-[var(--app-border)] p-3 sm:p-4" onSubmit={addComment}>
              <input
                className="min-w-0 flex-1 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm"
                dir="auto"
                maxLength={500}
                onChange={(event) => setCommentInput(event.target.value)}
                placeholder={text.commentPlaceholder}
                value={commentInput}
              />
              <button className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#3B82F6] text-white" type="submit">
                <Send size={17} />
              </button>
            </form>
          </aside>
        </div>
      )}
      {product && (
        <div className="fixed inset-x-0 bottom-0 top-28 z-40 w-full max-w-full overflow-x-clip overflow-y-auto bg-black/55 md:top-16">
          <section aria-label={product.item.title} aria-modal="true" className="min-h-full w-full max-w-full overflow-x-clip bg-[var(--app-background)] sm:ml-auto sm:max-w-3xl" dir="ltr" key={`${product.storeConfig.id}-${product.item.id}`} role="dialog">
            <ProductStorefrontView
              locale={locale}
              onClose={() => setProduct(null)}
              isGuest={isGuest}
              onGuestAction={onGuestAction}
              onContact={(context) => {
                setProduct(null)
                onContact(product.storeConfig, product.item, context)
              }}
              onOrder={(order) => {
                onCodOrder(order)
                showNotice(text.orderSuccess)
              }}
              product={product.item}
              storeConfig={product.storeConfig}
            />
          </section>
        </div>
      )}
      {sharePost && <div className="fixed inset-0 z-[60] grid w-full max-w-full place-items-center overflow-x-clip bg-black/60 p-3 sm:p-6" onClick={() => setSharePost(null)}><section aria-labelledby="share-title" aria-modal="true" className="w-full max-w-sm overflow-x-clip rounded-xl border border-[var(--app-border)] bg-[var(--app-background)] p-3 sm:p-6" onClick={(event) => event.stopPropagation()} role="dialog"><div className="flex min-w-0 items-center justify-between gap-2"><h2 className="min-w-0 font-bold" id="share-title">{text.shareTitle}</h2><button aria-label={text.close} className="shrink-0" onClick={() => setSharePost(null)} type="button"><X size={18} /></button></div><p className="mt-4 text-sm text-[var(--app-muted)]">{text.shareTo}</p><div className="mt-3 space-y-2">{chatContacts.map((chat) => <button className="flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-lg bg-[var(--app-surface)] px-3 text-left text-sm" key={chat.id} onClick={() => { showNotice(text.shared); setSharePost(null) }} type="button"><span className="truncate">{chat.name}</span><Send className="shrink-0" size={15} /></button>)}</div></section></div>}
    </div>
  )
}

type PostCardProps = {
  post: PostItem
  text: (typeof copy)[Locale]
  isSponsored: boolean
  isOwner: boolean
  isSaved: boolean
  isPinned: boolean
  onLike: () => void
  onComment: () => void
  onRepost: () => void
  onGift: () => void
  onShare: () => void
  onBoost: () => void
  onTag: (tag: string) => void
  onProduct: () => void
  onEdit: () => void
  onDelete: () => void
  onPin: () => void
  onSave: () => void
  onCopy: () => void
  onReport: () => void
  onOpenProfile?: () => void
}

function PostCard({ post, text, isSponsored, isOwner, isSaved, isPinned, onLike, onComment, onRepost, onGift, onShare, onBoost, onTag, onProduct, onEdit, onDelete, onPin, onSave, onCopy, onReport, onOpenProfile }: PostCardProps) {
  const [photoIndex, setPhotoIndex] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const commentsCount = post.commentsCount
  const captionParts = post.caption.split(/(#[\p{L}\p{N}_]+)/gu)
  return (
    <article className="min-w-0 w-full max-w-full overflow-x-clip px-4 py-5 sm:px-0" dir="ltr" id={`post-${post.id}`}>
      {post.repostedBy && <p className="mb-3 flex items-center gap-2 pl-1 text-xs text-[var(--app-muted)]"><Repeat2 size={14} />{text.repost}: {post.repostedBy}</p>}
      <header className="flex items-center gap-3">
        <button className="flex min-w-0 items-center gap-3 text-left" onClick={onOpenProfile} type="button">
          <img alt="" className="size-11 shrink-0 rounded-full object-cover" src={post.author.avatar} />
          <span className="min-w-0">
            <span className="flex items-center gap-1 text-sm font-bold">
              <span className="truncate">{post.author.name}</span>
              {post.author.isVerified && <BadgeCheck className="shrink-0 text-[#3B82F6]" fill="currentColor" size={15} />}
            </span>
            <span className="block truncate text-xs text-[var(--app-muted)]">@{post.author.handle}</span>
          </span>
        </button>
        <div className="ml-auto flex items-center gap-2">
          {isSponsored && <span className="rounded-full bg-[var(--app-surface)] px-2.5 py-1 text-[10px] font-semibold text-[var(--app-muted)]">{text.sponsored}</span>}
          {isOwner && <button aria-label={text.boost} className="flex min-h-8 shrink-0 items-center gap-1 rounded-full border border-[#3B82F6]/35 px-2.5 text-xs font-semibold text-[#3B82F6] hover:bg-[#3B82F6]/10" onClick={onBoost} type="button"><Zap size={13} />{text.boost}</button>}
        </div>
        <div className="relative">
          <button aria-label="More" aria-expanded={menuOpen} className="grid size-8 place-items-center text-[var(--app-muted)] hover:text-[var(--app-text)]" onClick={() => setMenuOpen((open) => !open)} type="button"><MoreHorizontal size={19} /></button>
          {menuOpen && <div className="absolute right-0 top-9 z-20 min-w-48 rounded-xl border border-[var(--app-border)] bg-[var(--app-background)] p-1 shadow-xl" role="menu">
            {(isOwner ? [
              { label: text.ownerEdit, action: onEdit },
              { label: text.ownerDelete, action: onDelete },
              { label: isPinned ? text.unpin : text.pin, action: onPin },
            ] : [
              { label: isSaved ? text.unsave : text.save, action: onSave },
              { label: text.copyLink, action: onCopy },
              { label: text.report, action: onReport },
            ]).map(({ action, label }) => <button className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-[var(--app-surface)]" key={label} onClick={() => { setMenuOpen(false); action() }} role="menuitem" type="button">{label}</button>)}
          </div>}
        </div>
      </header>
      {isPinned && <p className="mt-2 text-xs font-semibold text-[#3B82F6]">{text.pin}</p>}
      <p className="mb-3 mt-3 break-words text-sm leading-6 [overflow-wrap:anywhere]" dir="auto">{captionParts.map((part, index) => part.startsWith('#') ? <button className="max-w-full break-words text-[#3B82F6] [overflow-wrap:anywhere]" key={`${part}-${index}`} onClick={() => onTag(part)} type="button">{part}</button> : part)}</p>
      {post.mediaType === 'video' ? <VideoPlayer key={post.id} src={post.mediaUrls[0]} durationSeconds={post.durationSeconds ?? 180} text={text} /> : <div className="relative overflow-hidden rounded-xl bg-[var(--app-surface)]"><img alt={post.caption} className="aspect-[4/3] w-full object-cover sm:aspect-[1.25/1]" loading="lazy" src={post.mediaUrls[photoIndex]} />{post.mediaUrls.length > 1 && <><button aria-label="Previous photo" className="absolute left-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white" onClick={() => setPhotoIndex((index) => (index - 1 + post.mediaUrls.length) % post.mediaUrls.length)} type="button"><ChevronLeft size={20} /></button><button aria-label="Next photo" className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white" onClick={() => setPhotoIndex((index) => (index + 1) % post.mediaUrls.length)} type="button"><ChevronRight size={20} /></button><span className="absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-xs text-white">{photoIndex + 1}/{post.mediaUrls.length}</span><div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">{post.mediaUrls.map((_, index) => <span className={`size-1.5 rounded-full ${index === photoIndex ? 'bg-white' : 'bg-white/45'}`} key={index} />)}</div></>}</div>}
      {post.taggedProduct && <button className="mt-3 flex min-w-0 w-full items-center gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-2.5 text-left transition hover:border-[#3B82F6]/50 sm:gap-3 sm:p-3" onClick={onProduct} type="button"><img alt="" className="size-14 shrink-0 rounded-lg object-cover" src={post.taggedProduct.images[0]} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{post.taggedProduct.title}</span><span className="mt-1 block truncate text-xs text-[var(--app-muted)]">{text.product}</span></span><span className="shrink-0 whitespace-nowrap text-xs font-bold sm:text-sm">{post.taggedProduct.priceTND.toFixed(3)} TND</span><ShoppingBag className="shrink-0 text-[#3B82F6]" size={17} /></button>}
      <div className="mt-3 flex min-w-0 items-center justify-between gap-1 text-[var(--app-muted)]">
        <div className="flex min-w-0 items-center gap-0 sm:gap-3">
          <button aria-pressed={post.isLiked} className={`inline-flex min-h-9 items-center gap-1 rounded-lg px-1 text-xs whitespace-nowrap sm:gap-1.5 sm:px-2 ${post.isLiked ? 'text-rose-400' : 'hover:text-rose-400'}`} onClick={onLike} type="button"><Heart fill={post.isLiked ? 'currentColor' : 'none'} size={17} />{post.likesCount.toLocaleString()}</button>
          <button className="inline-flex min-h-9 items-center gap-1 rounded-lg px-1 text-xs whitespace-nowrap hover:text-[#3B82F6] sm:gap-1.5 sm:px-2" onClick={onComment} type="button"><MessageCircle size={17} />{commentsCount}</button>
          <button aria-pressed={post.isReposted} className={`inline-flex min-h-9 items-center gap-1 rounded-lg px-1 text-xs whitespace-nowrap sm:gap-1.5 sm:px-2 ${post.isReposted ? 'text-emerald-500' : 'hover:text-emerald-500'}`} onClick={onRepost} type="button"><Repeat2 size={17} />{post.repostsCount}</button>
        </div>
        <div className="flex shrink-0 items-center gap-0 sm:gap-1"><button className="inline-flex min-h-9 items-center gap-1 rounded-lg px-1 text-xs font-semibold whitespace-nowrap hover:text-[#3B82F6] sm:gap-1.5 sm:px-2" onClick={onGift} type="button"><Gift size={16} />{text.sendGift}</button><button aria-label={text.share} className="grid size-9 shrink-0 place-items-center rounded-lg hover:text-[#3B82F6]" onClick={onShare} type="button"><Send size={17} /></button></div>
      </div>
    </article>
  )
}

function VideoPlayer({ src, durationSeconds, text }: { src: string; durationSeconds: number; text: (typeof copy)[Locale] }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(true)
  const [currentTime, setCurrentTime] = useState(0)
  const [actualDuration, setActualDuration] = useState(durationSeconds)
  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = isMuted
  }, [isMuted])
  useEffect(() => {
    const node = containerRef.current
    const video = videoRef.current
    if (!node || !video || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) {
        video.pause()
        setIsPlaying(false)
      }
    }, { threshold: 0.15 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  const togglePlayback = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      void video.play()
      setIsPlaying(true)
    } else {
      video.pause()
      setIsPlaying(false)
    }
  }
  return <div className="group relative overflow-hidden rounded-xl bg-black" ref={containerRef}><video className="aspect-video w-full object-cover" onDurationChange={(event) => setActualDuration(Math.min(180, event.currentTarget.duration || durationSeconds))} onEnded={() => setIsPlaying(false)} onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)} playsInline preload="metadata" ref={videoRef} src={src} />{!isPlaying && <button aria-label={text.play} className="absolute inset-0 grid place-items-center bg-black/10 text-white" onClick={togglePlayback} type="button"><span className="grid size-14 place-items-center rounded-full bg-black/45 backdrop-blur"><Play fill="currentColor" size={23} /></span></button>}<div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-3 pb-3 pt-8 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100"><div className="flex items-center gap-2 text-white"><button aria-label={isPlaying ? text.pause : text.play} onClick={togglePlayback} type="button">{isPlaying ? <Pause size={17} /> : <Play fill="currentColor" size={17} />}</button><button aria-label={isMuted ? text.unmute : text.mute} onClick={() => { const video = videoRef.current; if (video) { video.muted = !video.muted; setIsMuted(video.muted) } }} type="button">{isMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}</button><span className="min-w-[82px] text-[11px] tabular-nums">{formatTime(currentTime)} / {formatTime(actualDuration)}</span><input aria-label="Video progress" className="h-1 min-w-0 flex-1 accent-[#3B82F6]" max={actualDuration || 180} min="0" onChange={(event) => { const value = Number(event.target.value); if (videoRef.current) videoRef.current.currentTime = value; setCurrentTime(value) }} step="0.1" type="range" value={Math.min(currentTime, actualDuration)} /></div></div></div>
}

export default HomePage
