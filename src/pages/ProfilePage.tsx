import { useEffect, useRef, useState } from 'react'
import {
  Camera,
  Check,
  Ellipsis,
  Film,
  Grid3X3,
  Heart,
  MapPin,
  MessageCircle,
  Play,
  Plus,
  Video,
  X,
  Zap,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { TUNISIAN_WILAYAS, WILAYA_LABELS } from '../data/tunisiaData'
import { sanitizeUserInput } from '../utils/sanitizeUserInput'
import SettingsModal from '../components/SettingsModal'
import MerchantStoreBuilder from '../components/store/MerchantStoreBuilder'
import { getProfileCopy } from './profileContent'
import type { Locale } from './authContent'
import { useBodyScrollLock } from '../hooks/useBodyScrollLock'
import type { CodOrder, StoreConfig, StoreProduct } from '../types/store'
import type { SubscriptionHistoryEntry, VerifiedSubscription } from '../types/account'
import type { BetaUser, ModerationReport } from '../components/admin/SuperAdminDashboard'
import type { PublicProfile } from '../types/profile'
import type { PostItem } from '../data/feedMockData'

type Theme = 'dark' | 'light'
type ContentTab = 'videos' | 'photos'
type ProfileTab = 'posts' | 'store'
type SettingsSection = 'preferences' | 'coins' | 'rewards'
type ProfileHighlight = { id: string; title: string; image: string }
type ProfilePost = {
  id: string
  type: 'video' | 'photo'
  image: string
  caption: string
  likes: number
  views?: number
}
const tunisianGifts = [
  { name: 'Arabic Coffee', icon: '☕', coins: 10 },
  { name: 'Jasmine', icon: '🌼', coins: 20 },
  { name: 'Hookah', icon: '🪔', coins: 50 },
  { name: 'Desert Falcon', icon: '🦅', coins: 100 },
  { name: 'Carthage Star', icon: '⭐', coins: 250 },
  { name: 'Hannibal Crown', icon: '👑', coins: 500 },
] as const

const panelClass =
  'rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)]'

function ProfilePage({
  locale,
  currentProfile,
  viewingProfile,
  posts,
  onLogout,
  onCloseSettings,
  onOpenStore,
  onOpenBoost,
  onContactStore,
  availableCoins: externalAvailableCoins,
  isVerified,
  isBusinessMode: isBusiness,
  requireVerifiedForRewards,
  onRequireVerifiedForRewardsChange,
  isSuperAdmin,
  userId,
  currentStoreConfig,
  verifiedSubscription,
  subscriptionHistory,
  codOrders,
  marketplaceProducts,
  onSpendCoins,
  onBuyCoins,
  onVerifiedSubscribe,
  onBusinessModeChange,
  onCodOrder,
  onOrderStatusChange,
  onMarketplaceProductsChange,
  onReleaseCoins,
  initialSettingsSection,
  betaUsers,
  coinBalances,
  moderationReports,
  onAdminCoinTopUp,
  onResolveModerationReport,
  onLocaleChange,
  onThemeChange,
  theme,
  onAvatarUpdate,
  followedUserIds = [],
  onToggleFollowUser,
  isGuest,
  onRequireAuth,
  onOpenChatWithUser,
}: {
  locale: Locale
  currentProfile: PublicProfile | null
  viewingProfile?: PublicProfile | null
  posts: PostItem[]
  onLogout: () => void
  onCloseSettings?: () => void
  onOpenStore: () => void
  onOpenBoost?: (postId: string) => void
  onContactStore: (storeConfig: StoreConfig, product: StoreProduct, context: string) => void
  isVerified: boolean
  isBusinessMode: boolean
  requireVerifiedForRewards: boolean
  onRequireVerifiedForRewardsChange: (required: boolean) => void
  isSuperAdmin: boolean
  userId: string
  currentStoreConfig: StoreConfig
  verifiedSubscription: VerifiedSubscription | null
  subscriptionHistory: SubscriptionHistoryEntry[]
  codOrders: CodOrder[]
  marketplaceProducts: StoreProduct[]
  availableCoins?: number
  onSpendCoins?: (amount: number) => boolean
  onBuyCoins?: (amount: number) => void
  onVerifiedSubscribe: () => void
  onBusinessModeChange: (enabled: boolean) => void
  onCodOrder: (order: CodOrder) => Promise<void> | void
  onOrderStatusChange: (orderId: string, status: 'confirmed' | 'cancelled') => Promise<void>
  onMarketplaceProductsChange: (products: StoreProduct[], config: StoreConfig) => Promise<void>
  onReleaseCoins?: (amount: number) => void
  initialSettingsSection?: SettingsSection
  betaUsers: BetaUser[]
  coinBalances: Record<string, number>
  moderationReports: ModerationReport[]
  onAdminCoinTopUp: (userId: string, amount: 100 | 500) => Promise<void>
  onResolveModerationReport: (reportId: string, action: 'approve' | 'remove') => void
  onLocaleChange: (locale: Locale) => void
  onThemeChange: (theme: Theme) => void
  theme: Theme
  onAvatarUpdate?: (newAvatarUrl: string) => void
  followedUserIds?: string[]
  onToggleFollowUser?: (userId: string) => void
  isGuest?: boolean
  onRequireAuth?: () => void
  onOpenChatWithUser?: (user: PublicProfile) => void
}) {
  const targetProfile = viewingProfile ?? currentProfile
  const isOwner = !viewingProfile || viewingProfile.id === userId
  const profileIsVerified = viewingProfile ? viewingProfile.isVerified : isVerified
  const profileIsBusiness = viewingProfile ? viewingProfile.isBusiness : isBusiness
  const [tab, setTab] = useState<ContentTab>('videos')
  const [profileTab, setProfileTab] = useState<ProfileTab>('posts')
  const isFollowing = targetProfile ? followedUserIds.includes(targetProfile.id) : false
  const [realFollowersCount, setRealFollowersCount] = useState<number>(targetProfile?.followers ?? 0)
  const [realFollowingCount, setRealFollowingCount] = useState<number>(targetProfile?.following ?? 0)

  useEffect(() => {
    let active = true
    const fetchCounts = async () => {
      if (!targetProfile?.id) return
      const [followersRes, followingRes] = await Promise.all([
        supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', targetProfile.id),
        supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', targetProfile.id),
      ])
      if (!active) return
      if (followersRes.count !== null) setRealFollowersCount(followersRes.count)
      if (followingRes.count !== null) setRealFollowingCount(followingRes.count)
    }
    void fetchCounts()
    return () => {
      active = false
    }
  }, [targetProfile?.id, isFollowing])
  const [isProfileEditorOpen, setIsProfileEditorOpen] = useState(false)
  const [editFullName, setEditFullName] = useState(currentProfile?.fullName ?? '')
  const [editUsername, setEditUsername] = useState(currentProfile?.username ?? '')
  const [editBio, setEditBio] = useState(currentProfile?.bio ?? '')
  const [editWilaya, setEditWilaya] = useState(currentProfile?.wilaya ?? '')

  useEffect(() => {
    if (currentProfile) {
      setEditFullName(currentProfile.fullName ?? '')
      setEditUsername(currentProfile.username ?? '')
      setEditBio(currentProfile.bio ?? '')
      setEditWilaya(currentProfile.wilaya ?? '')
    }
  }, [currentProfile])

  const handleSaveProfile = async () => {
    if (!userId) return
    const fullName = sanitizeUserInput(editFullName.trim(), 100)
    const username = sanitizeUserInput(editUsername.trim(), 50)
    const bio = sanitizeUserInput(editBio.trim(), 300)
    const wilaya = sanitizeUserInput(editWilaya.trim(), 100)

    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName,
        username,
        bio,
        wilaya,
      })
      .eq('id', userId)

    if (error) {
      setNotice(error.message)
      return
    }

    if (currentProfile) {
      currentProfile.fullName = fullName
      currentProfile.username = username
      currentProfile.bio = bio
      currentProfile.wilaya = wilaya
    }
    setIsProfileEditorOpen(false)
    setNotice(locale === 'FR' ? 'Profil mis à jour avec succès !' : locale === 'AR' ? 'تم تحديث الملف الشخصي بنجاح!' : 'Profile updated successfully!')
  }
  const [storyImage, setStoryImage] = useState<string | null>(null)
  const [isStoryOpen, setIsStoryOpen] = useState(false)
  const [highlights, setHighlights] = useState<ProfileHighlight[]>([])
  const [isHighlightEditorOpen, setIsHighlightEditorOpen] = useState(false)
  const [highlightTitle, setHighlightTitle] = useState('')
  const [highlightImage, setHighlightImage] = useState('')
  const [activeHighlight, setActiveHighlight] =
    useState<ProfileHighlight | null>(null)
  const [selectedPost, setSelectedPost] = useState<ProfilePost | null>(null)
  const [isGiftOpen, setIsGiftOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(Boolean(initialSettingsSection))
  const [settingsSection, setSettingsSection] = useState<SettingsSection>(
    initialSettingsSection ?? 'preferences',
  )
  const [localAvailableCoins, setLocalAvailableCoins] = useState(0)
  const availableCoins = externalAvailableCoins ?? localAvailableCoins
  const [pendingCoins, setPendingCoins] = useState(0)
  const [creatorPoolCoins, setCreatorPoolCoins] = useState(0)
  const [notice, setNotice] = useState('')
  const copy = getProfileCopy(locale)
  const boostLabel = locale === 'FR' ? 'Booster' : locale === 'AR' ? 'ترويج' : 'Boost'
  const emptyPostsLabel = locale === 'FR'
    ? 'Aucune publication pour le moment.'
    : locale === 'AR'
      ? 'لا توجد منشورات حاليًا.'
      : 'No posts yet.'
  useBodyScrollLock(Boolean(isSettingsOpen || initialSettingsSection || isGiftOpen || isStoryOpen || isHighlightEditorOpen || activeHighlight || selectedPost))
  const isArabicText = (value: string) => /[\u0600-\u06FF]/.test(value)
  const storyInput = useRef<HTMLInputElement>(null)
  const avatarInput = useRef<HTMLInputElement>(null)
  const [_isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false)

  const getInitials = (nameOrUsername: string) => {
    const parts = nameOrUsername.trim().split(/\s+/)
    if (parts.length >= 2) {
      return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase()
    }
    return (nameOrUsername.slice(0, 2) || 'NX').toUpperCase()
  }

  const handleAvatarUpload = async (file?: File) => {
    if (!file || !userId) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setNotice(copy.profile.avatarTypeError)
      return
    }
    if (file.size > 3 * 1024 * 1024) {
      setNotice(copy.profile.avatarSizeError)
      return
    }
    setIsUploadingAvatar(true)
    setAvatarLoadFailed(false)
    setNotice(copy.profile.uploadingAvatar)
    try {
      const fileExt = file.name.split('.').pop() ?? 'jpg'
      const filePath = `${userId}/${Date.now()}.${fileExt}`
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true })
      if (uploadError) throw uploadError

      const { data: publicUrlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)
      const publicUrl = publicUrlData.publicUrl

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', userId)
      if (updateError) throw updateError

      if (onAvatarUpdate) {
        onAvatarUpdate(publicUrl)
      }
      setNotice(copy.profile.avatarUpdated)
    } catch (error) {
      console.error('Failed to upload avatar', error)
      setNotice(error instanceof Error ? error.message : String(error))
    } finally {
      setIsUploadingAvatar(false)
    }
  }
  const profilePosts: ProfilePost[] = posts
    .filter((post) => post.author.id === targetProfile?.id)
    .map((post) => ({
      id: post.id,
      type: post.mediaType,
      image: post.mediaUrls[0] ?? '',
      caption: post.caption,
      likes: post.likesCount,
      ...(post.viewsCount === undefined ? {} : { views: post.viewsCount }),
    }))
  const profileData = {
    name: targetProfile?.fullName || targetProfile?.username || '',
    username: targetProfile?.username ?? '',
    bio: targetProfile?.bio ?? '',
    wilaya: targetProfile?.wilaya ?? '',
    followers: targetProfile?.followers ?? 0,
    following: targetProfile?.following ?? 0,
    avatar: targetProfile?.avatarUrl ?? '',
    hasActiveStory: Boolean(storyImage),
    posts: profilePosts,
  }
  const displayedPosts = profileData.posts.filter((post) =>
    tab === 'videos' ? post.type === 'video' : post.type === 'photo',
  )
  const totalLikes = profileData.posts.reduce((total, post) => total + post.likes, 0)
  const storyUrl = storyImage ?? profileData.posts[0]?.image ?? profileData.avatar
  const visibleProfileTab: ProfileTab = profileIsBusiness && isOwner ? profileTab : 'posts'
  const giftName = (name: string) => {
    const names: Record<string, string> = {
      'Arabic Coffee': copy.gift.arabicCoffee,
      Jasmine: copy.gift.jasmine,
      Hookah: copy.gift.hookah,
      'Desert Falcon': copy.gift.desertFalcon,
      'Carthage Star': copy.gift.carthageStar,
      'Hannibal Crown': copy.gift.hannibalCrown,
    }
    return names[name] ?? name
  }

  // The wallet is intentionally local state until account and payments APIs exist.
  useEffect(() => {
    if (!isStoryOpen) return
    const timer = window.setTimeout(() => setIsStoryOpen(false), 5000)
    return () => window.clearTimeout(timer)
  }, [isStoryOpen])

  useEffect(() => {
    if (!storyImage) return
    return () => URL.revokeObjectURL(storyImage)
  }, [storyImage])

  const openSettings = (section: SettingsSection) => {
    setSettingsSection(section)
    setIsSettingsOpen(true)
  }

  const openStoreFromSettings = () => {
    setIsSettingsOpen(false)
    setProfileTab('store')
    onOpenStore()
  }

  const spendCoins = (amount: number) => {
    if (onSpendCoins) return onSpendCoins(amount)
    if (availableCoins < amount) return false
    setLocalAvailableCoins((balance) => balance - amount)
    return true
  }

  const sendGift = (gift: (typeof tunisianGifts)[number]) => {
    if (!spendCoins(gift.coins)) {
      setNotice(copy.gift.insufficient.replace('{name}', gift.name))
      return
    }
    const creatorShare = Math.floor(gift.coins * 0.7)
    setPendingCoins((amount) => amount + creatorShare)
    setCreatorPoolCoins((amount) => amount + Math.floor(gift.coins * 0.1))
    setNotice(
      copy.gift.sent
        .replace('{icon}', gift.icon)
        .replace('{name}', gift.name)
        .replace('{amount}', creatorShare.toString()),
    )
    setIsGiftOpen(false)
  }

  const addStory = (file?: File) => {
    if (!file) return
    setStoryImage(URL.createObjectURL(file))
    setNotice(copy.profile.storyLive)
  }

  const loadHighlightImage = (file?: File) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') setHighlightImage(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const saveHighlight = () => {
    const title = sanitizeUserInput(highlightTitle.trim(), 80)
    if (!title || !highlightImage) {
      setNotice(copy.highlights.required)
      return
    }
    setHighlights((items) => [
      { id: crypto.randomUUID(), title, image: highlightImage },
      ...items,
    ])
    setHighlightTitle('')
    setHighlightImage('')
    setIsHighlightEditorOpen(false)
  }

  return (
    <div
      className="app-shell min-h-[calc(100dvh-7rem)] md:min-h-[calc(100dvh-4rem)] min-w-0 w-full max-w-full overflow-x-clip bg-[var(--app-background)] text-[var(--app-text)]"
      data-theme={theme}
      dir="ltr"
      lang={locale.toLowerCase()}
    >
      <div className="min-w-0 w-full max-w-full overflow-x-clip">
        <main
          className="min-w-0 w-full max-w-full overflow-x-clip px-3 pb-24 sm:px-8 lg:px-12 lg:pb-12"
          dir="ltr"
          id="my-space"
        >
          <div className="mx-auto min-w-0 w-full max-w-[920px]">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-left text-xs font-semibold uppercase tracking-[0.16em] text-[#3B82F6]" dir="ltr">
                  {copy.profile.yourCorner}
                </p>
                <h1 className="mt-1 text-left text-2xl font-bold tracking-tight sm:text-3xl" dir="ltr">
                  {copy.nav.profile}
                </h1>
              </div>
            </div>

            <section className={`${panelClass} min-w-0 w-full max-w-full overflow-x-clip p-3 sm:p-6`} dir="ltr">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-9">
                <div className="flex justify-center sm:justify-start">
                  <div className="relative shrink-0">
                    <button
                      aria-label={
                        profileData.hasActiveStory || storyImage
                          ? copy.profile.viewStory
                          : copy.profile.profilePhoto
                      }
                      className={`group relative size-[92px] overflow-hidden rounded-full p-[3px] sm:size-[112px] ${profileData.hasActiveStory || storyImage ? 'bg-gradient-to-tr from-[#3B82F6] via-blue-400 to-sky-300' : 'bg-[var(--app-border)]'}`}
                      onClick={() => {
                        if (profileData.hasActiveStory || storyImage) {
                          setIsStoryOpen(true)
                        } else if (isOwner) {
                          avatarInput.current?.click()
                        }
                      }}
                      type="button"
                    >
                      {profileData.avatar && !avatarLoadFailed ? (
                        <img
                          alt={profileData.name}
                          className="size-full rounded-full border-[3px] border-[var(--app-surface)] object-cover"
                          onError={() => setAvatarLoadFailed(true)}
                          src={profileData.avatar}
                        />
                      ) : (
                        <span className="grid size-full place-items-center rounded-full bg-[#3B82F6] text-lg font-bold text-white sm:text-2xl">
                          {getInitials(profileData.name || profileData.username || 'User')}
                        </span>
                      )}
                      {isOwner && (
                        <span className="absolute inset-0 grid place-items-center bg-black/40 opacity-0 transition group-hover:opacity-100">
                          <Camera className="text-white" size={24} />
                        </span>
                      )}
                    </button>
                    {isOwner && (
                      <>
                        <button
                          aria-label={copy.profile.changeAvatar ?? 'Change avatar'}
                          className="absolute bottom-0 right-0 grid size-8 place-items-center rounded-full border-[3px] border-[var(--app-surface)] bg-[#3B82F6] text-white transition hover:bg-blue-500"
                          onClick={() => avatarInput.current?.click()}
                          type="button"
                        >
                          <Camera size={15} strokeWidth={2.5} />
                        </button>
                        <input
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          onChange={(event) => handleAvatarUpload(event.target.files?.[0])}
                          ref={avatarInput}
                          type="file"
                        />
                        <button
                          aria-label={copy.profile.addStory}
                          className="absolute bottom-0 left-0 grid size-8 place-items-center rounded-full border-[3px] border-[var(--app-surface)] bg-emerald-600 text-white transition hover:bg-emerald-500"
                          onClick={() => storyInput.current?.click()}
                          type="button"
                        >
                          <Plus size={16} strokeWidth={3} />
                        </button>
                        <input
                          accept="image/*"
                          className="sr-only"
                          onChange={(event) => addStory(event.target.files?.[0])}
                          ref={storyInput}
                          type="file"
                        />
                      </>
                    )}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-start gap-x-2 gap-y-1 text-left">
                    <h2 className="text-left text-xl font-bold sm:text-2xl" dir="ltr">
                      {profileData.name}
                    </h2>
                    {profileIsVerified && (
                      <span
                        aria-label={copy.profile.verified}
                        className="inline-grid size-[19px] place-items-center rounded-full bg-[#3B82F6] text-white"
                        title={copy.profile.verified}
                      >
                        <Check size={13} strokeWidth={3} />
                      </span>
                    )}
                    {isOwner && (
                      <button
                        aria-label={copy.profile.moreOptions}
                        className="ml-auto hidden rounded-full p-2 text-[var(--app-muted)] hover:bg-[var(--app-background)] sm:block"
                        onClick={() => openSettings('preferences')}
                        type="button"
                      >
                        <Ellipsis size={20} />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-left text-sm text-[var(--app-muted)]" dir="ltr">
                    @{profileData.username}
                  </p>

                  <div className="mt-5 grid grid-cols-4 gap-3 border-y border-[var(--app-border)] py-4 sm:mt-6 sm:max-w-[560px] sm:gap-8">
                    <Stat
                      label={copy.profile.posts}
                      value={profileData.posts.length.toString()}
                    />
                    <Stat
                      label={copy.profile.followers}
                      value={realFollowersCount.toLocaleString()}
                    />
                    <Stat
                      label={copy.profile.following}
                      value={realFollowingCount.toLocaleString()}
                    />
                    <Stat label={copy.profile.likes} value={totalLikes.toLocaleString()} />
                  </div>

                  <p className="mt-4 break-words text-left text-sm leading-6 [overflow-wrap:anywhere]" dir={isArabicText(profileData.bio) ? 'rtl' : 'ltr'}>
                    {profileData.bio}
                  </p>
                  <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-[var(--app-muted)] sm:justify-start">
                    <MapPin size={14} />
                    <span dir="ltr">{profileData.wilaya}</span>
                  </p>

                  <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
                    {isOwner ? (
                      <>
                        <button
                          className="min-h-10 rounded-xl bg-[#3B82F6] px-5 text-sm font-semibold text-white transition hover:bg-blue-500"
                          onClick={() => {
                            setEditFullName(profileData.name)
                            setEditUsername(profileData.username)
                            setEditBio(profileData.bio)
                            setEditWilaya(profileData.wilaya)
                            setIsProfileEditorOpen(true)
                          }}
                          type="button"
                        >
                          {copy.profile.edit}
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          className={`min-h-10 rounded-xl px-5 text-sm font-semibold transition ${isFollowing ? 'border border-[var(--app-border)] bg-[var(--app-background)]' : 'bg-[#3B82F6] text-white hover:bg-blue-500'}`}
                          onClick={() => {
                            if (isGuest && onRequireAuth) {
                              onRequireAuth()
                              return
                            }
                            if (targetProfile && onToggleFollowUser) {
                              onToggleFollowUser(targetProfile.id)
                            }
                          }}
                          type="button"
                        >
                          {isFollowing ? (
                            <>
                              <Check className="mr-1 inline" size={15} />
                              {copy.profile.followingAction}
                            </>
                          ) : (
                            copy.profile.follow
                          )}
                        </button>
                        <button
                          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-background)] px-4 text-sm font-semibold transition hover:border-[#3B82F6]/50 hover:text-[#3B82F6]"
                          onClick={() => {
                            if (isGuest && onRequireAuth) {
                              onRequireAuth()
                              return
                            }
                            if (targetProfile && onOpenChatWithUser) {
                              onOpenChatWithUser(targetProfile)
                            }
                          }}
                          type="button"
                        >
                          <MessageCircle size={16} />
                          {copy.profile.message}
                        </button>
                        <button
                          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-background)] px-4 text-sm font-semibold transition hover:border-[#3B82F6]/50 hover:text-[#3B82F6]"
                          onClick={() => {
                            if (isGuest && onRequireAuth) {
                              onRequireAuth()
                              return
                            }
                            setIsGiftOpen(true)
                          }}
                          type="button"
                        >
                          🎁 {copy.profile.sendGift}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {notice && (
              <div
                className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#3B82F6]/25 bg-[#3B82F6]/10 px-4 py-3 text-sm"
                role="status"
              >
                <span>{notice}</span>
                <button
                  aria-label={copy.profile.dismiss}
                  className="shrink-0 text-[var(--app-muted)] hover:text-[var(--app-text)]"
                  onClick={() => setNotice('')}
                  type="button"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            <section className="mt-7 min-w-0 w-full max-w-full" aria-label={copy.profile.storyHighlights}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold">{copy.profile.storyHighlights}</h3>
              </div>
              <div className="no-scrollbar flex min-w-0 w-full max-w-full gap-4 overflow-x-auto pb-2">
                {highlights.map((highlight) => (
                  <button
                    className="flex shrink-0 flex-col items-center gap-2"
                    key={highlight.id}
                    onClick={() => setActiveHighlight(highlight)}
                    type="button"
                  >
                    <span className="rounded-full border border-[var(--app-border)] p-1">
                      <img
                        alt=""
                        className="size-[62px] rounded-full object-cover"
                        src={highlight.image}
                      />
                    </span>
                    <span className="text-xs text-[var(--app-muted)]">
                      {highlight.title}
                    </span>
                  </button>
                ))}
                {isOwner && (
                  <button
                    className="flex shrink-0 flex-col items-center gap-2"
                    onClick={() => setIsHighlightEditorOpen(true)}
                    type="button"
                  >
                    <span className="grid size-[70px] place-items-center rounded-full border border-dashed border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-muted)] transition hover:border-[#3B82F6] hover:text-[#3B82F6]">
                      <Plus size={22} />
                    </span>
                    <span className="text-xs text-[var(--app-muted)]">
                      {copy.profile.newHighlight}
                    </span>
                  </button>
                )}
              </div>
            </section>

            <section className="mt-8 min-w-0 w-full max-w-full overflow-x-clip" aria-label={copy.profile.yourPosts}>
              {isOwner && isBusiness && (
                <div
                  aria-label={copy.profile.yourPosts}
                  className="mb-4 grid min-w-0 w-full max-w-full grid-cols-2 border-b border-[var(--app-border)]"
                  role="tablist"
                >
                  <button
                    aria-selected={visibleProfileTab === 'posts'}
                    className={`min-w-0 border-b-2 px-2 py-3 text-sm font-semibold transition ${visibleProfileTab === 'posts' ? 'border-[#3B82F6] text-[#3B82F6]' : 'border-transparent text-[var(--app-muted)] hover:text-[var(--app-text)]'}`}
                    onClick={() => setProfileTab('posts')}
                    role="tab"
                    type="button"
                  >
                    {copy.profile.yourPosts}
                  </button>
                  <button
                    aria-selected={visibleProfileTab === 'store'}
                    className={`min-w-0 border-b-2 px-2 py-3 text-sm font-semibold transition ${visibleProfileTab === 'store' ? 'border-[#3B82F6] text-[#3B82F6]' : 'border-transparent text-[var(--app-muted)] hover:text-[var(--app-text)]'}`}
                    onClick={() => setProfileTab('store')}
                    role="tab"
                    type="button"
                  >
                    {copy.profile.storeTab}
                  </button>
                </div>
              )}
              {visibleProfileTab === 'posts' ? (
                <>
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold">{copy.profile.yourPosts}</h3>
                    <span className="shrink-0 text-xs text-[var(--app-muted)]">
                      {copy.profile.postCount.replace('{count}', profileData.posts.length.toString())}
                    </span>
                  </div>
                  <div
                    aria-label={copy.profile.postType}
                    className="mb-4 grid min-w-0 w-full max-w-full grid-cols-2 border-b border-[var(--app-border)]"
                    role="tablist"
                  >
                    <button
                      aria-selected={tab === 'videos'}
                      className={`flex items-center justify-center gap-2 border-b-2 py-3 text-sm font-semibold transition ${tab === 'videos' ? 'border-[#3B82F6] text-[#3B82F6]' : 'border-transparent text-[var(--app-muted)] hover:text-[var(--app-text)]'}`}
                      onClick={() => setTab('videos')}
                      role="tab"
                      type="button"
                    >
                      <Film size={16} />
                      {copy.profile.videos} 🎬
                    </button>
                    <button
                      aria-selected={tab === 'photos'}
                      className={`flex items-center justify-center gap-2 border-b-2 py-3 text-sm font-semibold transition ${tab === 'photos' ? 'border-[#3B82F6] text-[#3B82F6]' : 'border-transparent text-[var(--app-muted)] hover:text-[var(--app-text)]'}`}
                      onClick={() => setTab('photos')}
                      role="tab"
                      type="button"
                    >
                      <Grid3X3 size={16} />
                      {copy.profile.photos} 📸
                    </button>
                  </div>
                  <div className="grid min-w-0 w-full max-w-full grid-cols-3 gap-1.5 sm:gap-3">
                    {displayedPosts.map((post) => (
                      <PostTile
                        isOwner={isOwner}
                        key={post.id}
                        viewLabel={copy.profile.viewPost}
                        boostLabel={boostLabel}
                        viewsLabel={copy.profile.views}
                        onBoost={() => {
                          if (onOpenBoost) onOpenBoost(post.id)
                          else {
                            openSettings('coins')
                            setNotice(copy.profile.chooseVideo)
                          }
                        }}
                        onOpen={() => setSelectedPost(post)}
                        post={post}
                      />
                    ))}
                  </div>
                  {!displayedPosts.length && <p className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-10 text-center text-sm text-[var(--app-muted)]">{emptyPostsLabel}</p>}
                </>
              ) : isOwner && isBusiness ? (
                <div className="min-w-0 w-full h-auto overflow-visible">
                  <MerchantStoreBuilder
                    codOrders={codOrders}
                    currentStore={currentStoreConfig}
                    key={currentStoreConfig.id}
                    locale={locale}
                    merchantId={userId}
                    products={marketplaceProducts}
                    onContact={onContactStore}
                    onOrderStatusChange={onOrderStatusChange}
                    onOrder={onCodOrder}
                    onProductsChange={onMarketplaceProductsChange}
                  />
                </div>
              ) : null}
            </section>
          </div>
        </main>
      </div>

      {(isSettingsOpen || initialSettingsSection) && (
        <SettingsModal
          availableCoins={availableCoins}
          creatorPoolCoins={creatorPoolCoins}
          posts={posts.filter((post) => post.author.id === userId)}
          initialSection={initialSettingsSection ?? settingsSection}
          locale={locale}
          totalLikes={totalLikes}
          followers={profileData.followers}
          businessActive={isBusiness}
          requireVerifiedForRewards={requireVerifiedForRewards}
          onRequireVerifiedForRewardsChange={onRequireVerifiedForRewardsChange}
          verifiedSubscription={verifiedSubscription}
          subscriptionHistory={subscriptionHistory}
          onVerifiedSubscribe={onVerifiedSubscribe}
          onOpenStore={openStoreFromSettings}
          onBusinessModeChange={onBusinessModeChange}
          onBuyCoins={(amount: number) => {
            if (onBuyCoins) onBuyCoins(amount)
            else setLocalAvailableCoins((balance) => balance + amount)
          }}
          onClose={() => {
            setIsSettingsOpen(false)
            onCloseSettings?.()
          }}
          onLocaleChange={onLocaleChange}
          onLogout={onLogout}
          onReleaseCoins={() => {
            if (onReleaseCoins) onReleaseCoins(pendingCoins)
            else setLocalAvailableCoins((balance) => balance + pendingCoins)
            setPendingCoins(0)
          }}
          onSpendCoins={spendCoins}
          onOpenBoost={onOpenBoost}
          betaUsers={betaUsers}
          coinBalances={coinBalances}
          moderationReports={moderationReports}
          isSuperAdmin={isSuperAdmin}
          onAdminCoinTopUp={onAdminCoinTopUp}
          onResolveModerationReport={onResolveModerationReport}
          onThemeChange={onThemeChange}
          pendingCoins={pendingCoins}
          theme={theme}
        />
      )}

      {isStoryOpen && (
        <div
          aria-label={copy.profile.storyViewer}
          aria-modal="true"
          className="fixed inset-0 z-[60] grid w-full max-w-full place-items-center overflow-x-clip bg-black p-3 sm:p-6"
          onClick={() => setIsStoryOpen(false)}
          role="dialog"
        >
          <div
            className="relative h-full max-h-[850px] w-full max-w-[460px] overflow-hidden rounded-3xl bg-[#14171D]"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              alt={`${profileData.name}'s story`}
              className="absolute inset-0 size-full object-cover"
              src={storyUrl}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/20" />
            <div className="absolute inset-x-3 top-3 flex gap-1">
              <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/40">
                <span className="story-progress block h-full rounded-full bg-white" />
              </span>
            </div>
            <div className="absolute inset-x-4 top-7 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <img
                  alt=""
                  className="size-9 rounded-full border border-white/60 object-cover"
                  src={profileData.avatar}
                />
      {isProfileEditorOpen && (
        <div
          className="fixed inset-0 z-[70] grid w-full max-w-full place-items-center overflow-x-clip bg-black/65 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setIsProfileEditorOpen(false)}
        >
          <section
            aria-labelledby="profile-editor-title"
            aria-modal="true"
            className="max-h-[90dvh] w-full max-w-lg overflow-x-clip overflow-y-auto rounded-2xl border border-[var(--app-border)] bg-[var(--app-background)] p-4 shadow-2xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-bold" id="profile-editor-title">
                {copy.profile.edit}
              </h2>
              <button
                aria-label={copy.common.close}
                className="grid size-9 shrink-0 place-items-center rounded-full text-[var(--app-muted)] hover:bg-[var(--app-surface)]"
                onClick={() => setIsProfileEditorOpen(false)}
                type="button"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 space-y-4">
              <label className="block text-left text-sm font-medium">
                Full Name
                <input
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm outline-none focus:border-[#3B82F6]"
                  maxLength={100}
                  onChange={(event) => setEditFullName(event.target.value)}
                  value={editFullName}
                />
              </label>
              <label className="block text-left text-sm font-medium">
                Username
                <input
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm outline-none focus:border-[#3B82F6]"
                  maxLength={50}
                  onChange={(event) => setEditUsername(event.target.value)}
                  value={editUsername}
                />
              </label>
              <label className="block text-left text-sm font-medium">
                Bio
                <textarea
                  className="mt-1.5 min-h-24 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3 text-sm outline-none focus:border-[#3B82F6]"
                  maxLength={300}
                  onChange={(event) => setEditBio(event.target.value)}
                  value={editBio}
                />
              </label>
              <label className="block text-left text-sm font-medium">
                Wilaya
                <select
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm outline-none focus:border-[#3B82F6]"
                  onChange={(event) => setEditWilaya(event.target.value)}
                  value={editWilaya}
                >
                  <option value="">Select Wilaya</option>
                  {TUNISIAN_WILAYAS.map((wilaya, index) => (
                    <option key={wilaya} value={WILAYA_LABELS[locale][index]}>
                      {WILAYA_LABELS[locale][index]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                className="min-h-10 rounded-xl border border-[var(--app-border)] px-4 text-sm font-semibold"
                onClick={() => setIsProfileEditorOpen(false)}
                type="button"
              >
                {copy.common.cancel}
              </button>
              <button
                className="min-h-10 rounded-xl bg-[#3B82F6] px-4 text-sm font-semibold text-white transition hover:bg-blue-500"
                onClick={handleSaveProfile}
                type="button"
              >
                {copy.highlights.save}
              </button>
            </div>
          </section>
        </div>
      )}
                <span className="text-sm font-semibold">
                  {profileData.username}
                </span>
                <span className="text-xs text-white/75">{copy.profile.storyTime}</span>
              </div>
              <button
                aria-label={copy.profile.closeStory}
                className="rounded-full bg-black/20 p-2"
                onClick={() => setIsStoryOpen(false)}
                type="button"
              >
                <X size={20} />
              </button>
            </div>
            <p className="absolute bottom-10 left-5 right-5 text-center text-sm font-medium text-white drop-shadow">
              A little moment from Tunisia ✨
            </p>
          </div>
        </div>
      )}

      {activeHighlight && (
        <div
          aria-label={copy.highlights.viewer}
          aria-modal="true"
          className="fixed inset-0 z-[70] w-full max-w-full overflow-x-clip bg-black"
          onClick={() => setActiveHighlight(null)}
          role="dialog"
        >
          <img
            alt={activeHighlight.title}
            className="absolute inset-0 size-full object-contain"
            src={activeHighlight.image}
          />
          <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent p-5 text-white">
            <h2 className="text-left text-lg font-semibold" dir="ltr">
              {activeHighlight.title}
            </h2>
            <button
              aria-label={copy.highlights.closeViewer}
              className="grid size-10 place-items-center rounded-full bg-black/35"
              onClick={() => setActiveHighlight(null)}
              type="button"
            >
              <X size={20} />
            </button>
          </div>
        </div>
      )}

      {isHighlightEditorOpen && (
        <div
          className="fixed inset-0 z-[70] grid w-full max-w-full place-items-center overflow-x-clip bg-black/65 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setIsHighlightEditorOpen(false)}
        >
          <section
            aria-labelledby="highlight-editor-title"
            aria-modal="true"
            className="max-h-[90dvh] w-full max-w-lg overflow-x-clip overflow-y-auto rounded-2xl border border-[var(--app-border)] bg-[var(--app-background)] p-3 shadow-2xl sm:p-6"
            dir="ltr"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-left text-xl font-bold" dir="ltr" id="highlight-editor-title">
                {copy.highlights.create}
              </h2>
              <button
                aria-label={copy.highlights.close}
                className="grid size-9 shrink-0 place-items-center rounded-full text-[var(--app-muted)] hover:bg-[var(--app-surface)]"
                onClick={() => setIsHighlightEditorOpen(false)}
                type="button"
              >
                <X size={18} />
              </button>
            </div>
            <label className="mt-5 block text-left text-sm font-medium" dir="ltr">
              {copy.highlights.title}
              <input
                className="mt-2 min-h-11 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-left outline-none focus:border-[#3B82F6]"
                dir="auto"
                maxLength={80}
                onChange={(event) => setHighlightTitle(sanitizeUserInput(event.target.value, 80))}
                placeholder={copy.highlights.titlePlaceholder}
                value={highlightTitle}
              />
            </label>
            <label className="mt-4 flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--app-border)] px-4 text-left text-sm font-semibold transition hover:border-[#3B82F6] hover:text-[#3B82F6]">
              <Camera size={17} />
              {copy.highlights.upload}
              <input
                accept="image/*"
                className="sr-only"
                onChange={(event) => loadHighlightImage(event.target.files?.[0])}
                type="file"
              />
            </label>
            <p className="mt-5 text-left text-sm font-medium" dir="ltr">
              {copy.highlights.samples}
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {profileData.posts.slice(0, 3).map((post) => (
                <button
                  aria-pressed={highlightImage === post.image}
                  className={`aspect-square overflow-hidden rounded-lg border-2 ${highlightImage === post.image ? 'border-[#3B82F6]' : 'border-transparent'}`}
                  key={post.id}
                  onClick={() => setHighlightImage(post.image)}
                  type="button"
                >
                  <img alt={post.caption} className="size-full object-cover" src={post.image} />
                </button>
              ))}
            </div>
            {highlightImage && (
              <img
                alt=""
                className="mt-4 aspect-video w-full rounded-xl object-cover"
                src={highlightImage}
              />
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button
                className="min-h-10 rounded-xl border border-[var(--app-border)] px-4 text-sm font-semibold"
                onClick={() => setIsHighlightEditorOpen(false)}
                type="button"
              >
                {copy.highlights.cancel}
              </button>
              <button
                className="min-h-10 rounded-xl bg-[#3B82F6] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
                disabled={!highlightTitle.trim() || !highlightImage}
                onClick={saveHighlight}
                type="button"
              >
                {copy.highlights.save}
              </button>
            </div>
          </section>
        </div>
      )}

      {selectedPost && (
        <div
          className="fixed inset-0 z-[60] grid w-full max-w-full place-items-center overflow-x-clip bg-black/75 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setSelectedPost(null)}
        >
          <section
            aria-label={copy.profile.postPreview}
            aria-modal="true"
            className="grid max-h-[90dvh] w-full max-w-3xl overflow-x-clip overflow-y-auto rounded-3xl border border-[var(--app-border)] bg-[var(--app-background)] sm:grid-cols-[1.1fr_0.9fr]"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="relative min-h-[280px] bg-[var(--app-surface)] sm:min-h-[470px]">
              <img
                alt={selectedPost.caption}
                className="absolute inset-0 size-full object-cover"
                src={selectedPost.image}
              />
              {selectedPost.type === 'video' && (
                <span className="absolute left-4 top-4 grid size-9 place-items-center rounded-full bg-black/45 text-white">
                  <Play fill="currentColor" size={15} />
                </span>
              )}
            </div>
            <div className="flex min-h-[280px] flex-col p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <img
                    alt=""
                    className="size-9 rounded-full object-cover"
                    src={profileData.avatar}
                  />
                  <span className="text-sm font-semibold">
                    {profileData.username}
                  </span>
                </div>
                <button
                  aria-label={copy.profile.closePost}
                  className="text-[var(--app-muted)] hover:text-[var(--app-text)]"
                  onClick={() => setSelectedPost(null)}
                  type="button"
                >
                  <X size={19} />
                </button>
              </div>
              <p className="mt-5 break-words text-left text-sm leading-6 [overflow-wrap:anywhere]" dir={isArabicText(selectedPost.caption) ? 'rtl' : 'ltr'}>
                {selectedPost.caption}
              </p>
              <div className="mt-auto flex items-center justify-between border-t border-[var(--app-border)] pt-4 text-sm text-[var(--app-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Heart size={17} />
                  {selectedPost.likes.toLocaleString()}
                </span>
                {selectedPost.type === 'video' && (
                  <span className="inline-flex items-center gap-1.5">
                    <Play size={15} />
                    {selectedPost.views?.toLocaleString()} {copy.profile.views}
                  </span>
                )}
              </div>
              {isOwner && selectedPost.type === 'video' && (
                <button
                  className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#3B82F6] px-4 text-sm font-semibold text-white hover:bg-blue-500"
                  onClick={() => {
                    setSelectedPost(null)
                      openSettings('coins')
                  }}
                  type="button"
                >
                  🚀 {copy.profile.boostVideo}
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {isGiftOpen && (
        <div
          className="fixed inset-0 z-[60] grid w-full max-w-full place-items-center overflow-x-clip bg-black/65 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setIsGiftOpen(false)}
        >
          <section
            aria-labelledby="gift-title"
            aria-modal="true"
            className="max-h-[90dvh] w-full max-w-lg overflow-x-clip overflow-y-auto rounded-3xl border border-[var(--app-border)] bg-[var(--app-background)] p-3 shadow-2xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#3B82F6]">
                  {copy.gift.celebrate}
                </p>
                <h3 className="mt-1 text-xl font-bold" id="gift-title">
                  {copy.gift.title}
                </h3>
              </div>
              <button
                aria-label={copy.gift.close}
                className="rounded-full p-2 text-[var(--app-muted)] hover:bg-[var(--app-surface)] hover:text-[var(--app-text)]"
                onClick={() => setIsGiftOpen(false)}
                type="button"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-2 text-sm text-[var(--app-muted)]">
              {copy.gift.available}: {availableCoins} {copy.gift.coins}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {tunisianGifts.map((gift) => (
                <button
                  className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 text-left transition hover:border-[#3B82F6]/60 hover:bg-[#3B82F6]/5 disabled:opacity-40"
                  disabled={availableCoins < gift.coins}
                  key={gift.name}
                  onClick={() => sendGift(gift)}
                  type="button"
                >
                  <span className="text-2xl">{gift.icon}</span>
                  <span className="mt-3 block text-xs font-semibold">
                    {giftName(gift.name)}
                  </span>
                  <span className="mt-1 block text-xs text-[var(--app-muted)]">
                    {gift.coins} {copy.gift.coins}
                  </span>
                </button>
              ))}
            </div>
            <button
              className="mt-4 min-h-11 w-full rounded-xl border border-[var(--app-border)] px-4 text-sm font-semibold transition hover:border-[#3B82F6] hover:text-[#3B82F6]"
              onClick={() => {
                setIsGiftOpen(false)
                openSettings('coins')
              }}
              type="button"
            >
              {copy.settings.topUp}
            </button>
            <p className="mt-4 text-xs leading-5 text-[var(--app-muted)]">
              {copy.gift.split}
            </p>
          </section>
        </div>
      )}
    </div>
  )
}

function Stat({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <div className="text-left" dir="ltr">
      <p className="text-base font-bold sm:text-lg">{value}</p>
      <p className="mt-0.5 text-left text-xs text-[var(--app-muted)]" dir="ltr">
        {label}
      </p>
    </div>
  )
}

function PostTile({
  boostLabel,
  isOwner,
  onBoost,
  onOpen,
  post,
  viewLabel,
  viewsLabel,
}: {
  boostLabel: string
  isOwner: boolean
  onBoost: () => void
  onOpen: () => void
  post: ProfilePost
  viewLabel: string
  viewsLabel: string
}) {
  return (
    <div className="group relative aspect-square overflow-hidden rounded-lg bg-[var(--app-surface)] sm:rounded-xl">
      <button
        aria-label={viewLabel.replace('{caption}', post.caption)}
        className="absolute inset-0 size-full"
        onClick={onOpen}
        type="button"
      >
        <img
          alt={post.caption}
          className="size-full object-cover transition duration-500 group-hover:scale-105"
          loading="lazy"
          src={post.image}
        />
        <span className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/20 opacity-70 transition group-hover:opacity-100" />
        {post.type === 'video' ? (
          <span className="absolute right-2 top-2 text-white drop-shadow">
            <Video fill="currentColor" size={17} />
          </span>
        ) : (
          <span className="absolute right-2 top-2 text-white drop-shadow">
            <Camera size={17} />
          </span>
        )}
        {post.type === 'video' && (
          <span className="absolute bottom-2 left-2 flex items-center gap-1 text-xs font-semibold text-white drop-shadow">
            <Play fill="currentColor" size={12} />
            {post.views?.toLocaleString()} {viewsLabel}
          </span>
        )}
      </button>
      {isOwner && (
        <button
          className="absolute bottom-2 right-2 z-10 rounded-full bg-black/55 px-2 py-1 text-[10px] font-semibold text-white opacity-100 backdrop-blur transition hover:bg-[#3B82F6] sm:opacity-0 sm:group-hover:opacity-100"
          onClick={onBoost}
          type="button"
        >
          <span className="inline-flex items-center gap-1"><Zap size={12} />{boostLabel}</span>
        </button>
      )}
    </div>
  )
}

export default ProfilePage
