import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowDownToLine,
  BadgeCheck,
  BriefcaseBusiness,
  ChevronRight,
  Coins,
  CreditCard,
  LogOut,
  Moon,
  Store,
  Sun,
  Wallet,
  X,
  Zap,
} from 'lucide-react'
import { getAuthCopy, type Locale, type ModalKind } from '../pages/authContent'
import { getProfileCopy } from '../pages/profileContent'
import { sanitizeUserInput } from '../utils/sanitizeUserInput'
import type { PostItem } from '../data/feedMockData'
import { isValidTunisianPhone } from '../data/tunisiaData'
import type { SubscriptionHistoryEntry, VerifiedSubscription } from '../types/account'
import { useBodyScrollLock } from '../hooks/useBodyScrollLock'
import SuperAdminDashboard, {
  type BetaUser,
  type ModerationReport,
} from './admin/SuperAdminDashboard'
import { recordDiagnostic } from '../utils/healthMonitor'

type Theme = 'dark' | 'light'
const coinsToTnd = (coins: number) => (coins * 0.1).toFixed(2)
type HubSection = 'preferences' | 'coins' | 'rewards'
type UpgradeKind = 'verified'
type CoinPackage = { name: string; coins: number; price: number }
type PaymentMethod = 'd17' | 'card'

type SettingsModalProps = {
  availableCoins: number
  creatorPoolCoins: number
  initialSection: HubSection
  pendingCoins: number
  followers: number
  totalLikes: number
  businessActive: boolean
  requireVerifiedForRewards: boolean
  onRequireVerifiedForRewardsChange: (required: boolean) => void
  verifiedSubscription: VerifiedSubscription | null
  subscriptionHistory: SubscriptionHistoryEntry[]
  locale: Locale
  posts: PostItem[]
  theme: Theme
  onClose: () => void
  onLogout: () => void
  onLocaleChange: (locale: Locale) => void
  onThemeChange: (theme: Theme) => void
  onBuyCoins: (amount: number) => void
  onReleaseCoins: () => void
  onSpendCoins: (amount: number) => boolean
  onVerifiedSubscribe: () => void
  onBusinessModeChange: (enabled: boolean) => void
  onOpenStore: () => void
  onOpenBoost?: (postId: string) => void
  betaUsers: BetaUser[]
  coinBalances: Record<string, number>
  moderationReports: ModerationReport[]
  isSuperAdmin: boolean
  onAdminCoinTopUp: (userId: string, amount: 100 | 500) => Promise<void>
  onResolveModerationReport: (reportId: string, action: 'approve' | 'remove') => void
}

const cardClass =
  'min-w-0 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3 sm:p-6'
const secondaryButtonClass =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[var(--app-border)] px-4 text-sm font-semibold transition hover:border-[#3B82F6]/50 hover:text-[#3B82F6] disabled:cursor-not-allowed disabled:opacity-45'
const formatCreatorPayout = (coins: number) => Number(coinsToTnd(coins)).toFixed(3)

const upgradeCopy = {
  EN: {
    balance: 'Your current balance',
    insufficient: 'Insufficient balance',
    recharge: 'Recharge your balance',
    seeMore: 'See more',
    verifiedBadge: 'Verified Badge',
    verifiedPrice: '150 Coins / 15 DT · 30 days',
    buyOffer: 'Get this offer (150 Coins)',
    renew: 'Renew subscription',
    subscriptionActive: 'Subscribed — Valid from',
    dateSeparator: 'to',
    renewalNotice: 'Your subscription is expiring soon. Renew to keep your badge active.',
    history: 'Subscription history',
    emptyHistory: 'You do not have any subscriptions yet.',
    statusActive: 'Active',
    statusExpired: 'Expired',
    benefits: [
      'Blue checkmark on your profile and feed.',
      'Protection against impersonation.',
      'Priority in comments and reach.',
    ],
    d17: 'D17 / e-Dinar',
    card: 'Carte Bancaire',
    paymentAccount: 'D17 / e-Dinar phone number',
    cardNumber: 'Card number',
    expiry: 'Expiry date (MM/YY)',
    cvv: 'CVV',
    pay: 'Pay and recharge',
    checkoutTitle: 'Payment checkout',
    checkoutDisclaimer: 'Demo checkout only. No real payment is processed.',
    checkoutError: 'Enter valid payment details to continue.',
    checkoutComplete: '{amount} Coins added to your balance.',
    businessFree: 'Business Mode is free',
    businessDescription: 'Open your storefront and access merchant tools at no cost.',
    businessOn: 'Turn Business Mode off',
    businessOff: 'Turn Business Mode on',
  },
  FR: {
    balance: 'Votre solde actuel',
    insufficient: 'Solde insuffisant',
    recharge: 'Recharger votre solde',
    seeMore: 'Voir plus',
    verifiedBadge: 'Badge vérifié',
    verifiedPrice: '150 coins / 15 DT · 30 jours',
    buyOffer: 'Get this offer (150 Coins)',
    renew: "Renouveler l'abonnement",
    subscriptionActive: 'Abonné — Valable du',
    dateSeparator: 'au',
    renewalNotice: 'Votre abonnement arrive bientôt à expiration. Renouvelez-le pour conserver votre badge.',
    history: 'Historique des abonnements',
    emptyHistory: 'Vous n\'avez aucun abonnement pour le moment.',
    statusActive: 'Actif',
    statusExpired: 'Expiré',
    benefits: [
      'Coche bleue sur votre profil et dans le fil.',
      'Protection contre l’usurpation d’identité.',
      'Priorité dans les commentaires et la portée.',
    ],
    d17: 'D17 / e-Dinar',
    card: 'Carte Bancaire',
    paymentAccount: 'Numéro de téléphone D17 / e-Dinar',
    cardNumber: 'Numéro de carte',
    expiry: 'Date d’expiration (MM/AA)',
    cvv: 'CVV',
    pay: 'Payer et recharger',
    checkoutTitle: 'Paiement de démonstration',
    checkoutDisclaimer: 'Paiement de démonstration : aucune transaction réelle n’est effectuée.',
    checkoutError: 'Saisissez des informations de paiement valides.',
    checkoutComplete: '{amount} coins ajoutés à votre solde.',
    businessFree: 'Le mode professionnel est gratuit',
    businessDescription: 'Ouvrez votre boutique et accédez gratuitement aux outils marchands.',
    businessOn: 'Désactiver le mode professionnel',
    businessOff: 'Activer le mode professionnel',
  },
  AR: {
    balance: 'رصيدك الحالي',
    insufficient: 'الرصيد غير كافٍ',
    recharge: 'اشحن رصيدك',
    seeMore: 'عرض المزيد',
    verifiedBadge: 'شارة التوثيق',
    verifiedPrice: '١٥٠ عملة / ١٥ د.ت · ٣٠ يومًا',
    buyOffer: 'Get this offer (150 Coins)',
    renew: 'تجديد الاشتراك',
    subscriptionActive: 'مشترك — صالح من',
    dateSeparator: 'إلى',
    renewalNotice: 'اشتراكك على وشك الانتهاء. جدّده للحفاظ على شارة التوثيق.',
    history: 'سجل الاشتراكات',
    emptyHistory: 'ليس لديك أي اشتراك حتى الآن.',
    statusActive: 'نشط',
    statusExpired: 'منتهي',
    benefits: [
      'شارة زرقاء على ملفك الشخصي والخلاصة.',
      'الحماية من انتحال الشخصية.',
      'أولوية في التعليقات والوصول.',
    ],
    d17: 'D17 / e-Dinar',
    card: 'Carte Bancaire',
    paymentAccount: 'رقم هاتف D17 / e-Dinar',
    cardNumber: 'رقم البطاقة',
    expiry: 'تاريخ الانتهاء (MM/YY)',
    cvv: 'رمز CVV',
    pay: 'ادفع واشحن',
    checkoutTitle: 'إتمام الدفع',
    checkoutDisclaimer: 'دفع تجريبي فقط. لن تتم معالجة أي معاملة حقيقية.',
    checkoutError: 'أدخل بيانات دفع صحيحة للمتابعة.',
    checkoutComplete: 'تمت إضافة {amount} عملة إلى رصيدك.',
    businessFree: 'وضع الأعمال مجاني',
    businessDescription: 'افتح متجرك واستخدم أدوات التاجر مجانًا.',
    businessOn: 'إيقاف وضع الأعمال',
    businessOff: 'تفعيل وضع الأعمال',
  },
} as const

function SettingsModal({
  availableCoins,
  creatorPoolCoins,
  initialSection,
  pendingCoins,
  followers,
  totalLikes,
  businessActive,
  requireVerifiedForRewards,
  onRequireVerifiedForRewardsChange,
  verifiedSubscription,
  subscriptionHistory,
  locale,
  posts,
  theme,
  onClose,
  onLogout,
  onLocaleChange,
  onThemeChange,
  onBuyCoins,
  onReleaseCoins,
  onSpendCoins,
  onVerifiedSubscribe,
  onBusinessModeChange,
  onOpenStore,
  onOpenBoost,
  betaUsers,
  coinBalances,
  moderationReports,
  isSuperAdmin,
  onAdminCoinTopUp,
  onResolveModerationReport,
}: SettingsModalProps) {
  const [section, setSection] = useState<HubSection>(
    initialSection,
  )
  const [showRedeem, setShowRedeem] = useState(false)
  const [redeemMethod, setRedeemMethod] = useState<'d17' | 'rib'>('d17')
  const [redeemValue, setRedeemValue] = useState('')
  const [redeemAmount, setRedeemAmount] = useState('')
  const [redeemMessage, setRedeemMessage] = useState('')
  const [notice, setNotice] = useState('')
  const [selectedUpgrade, setSelectedUpgrade] = useState<UpgradeKind | null>(null)
  const [upgradeMessage, setUpgradeMessage] = useState('')
  const [checkoutPackage, setCheckoutPackage] = useState<CoinPackage | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('d17')
  const [paymentPhone, setPaymentPhone] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvv, setCardCvv] = useState('')
  const [checkoutError, setCheckoutError] = useState('')
  const [currentTime, setCurrentTime] = useState(0)
  const [activeLegal, setActiveLegal] = useState<ModalKind | null>(null)
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState(false)
  const coinPackagesRef = useRef<HTMLDivElement>(null)
  const copy = getAuthCopy(locale)
  const ui = getProfileCopy(locale)
  const text = ui.settings
  const common = ui.common
  useEffect(() => {
    const updateTime = () => setCurrentTime(Date.now())
    updateTime()
    const timer = window.setInterval(updateTime, 60_000)
    return () => window.clearInterval(timer)
  }, [])
  const isEndDateReached = (endDate: string) => {
    const parsedEndDate = new Date(endDate)
    if (Number.isNaN(parsedEndDate.getTime())) return true
    const today = new Date(currentTime)
    return new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() >=
      new Date(parsedEndDate.getFullYear(), parsedEndDate.getMonth(), parsedEndDate.getDate()).getTime()
  }
  const subscriptionIsCurrent =
    verifiedSubscription?.status === 'active' &&
    !isEndDateReached(verifiedSubscription.endDate)
  const isRewardsEligible =
    !businessActive &&
    followers >= 1000 &&
    totalLikes >= 10000 &&
    (!requireVerifiedForRewards || subscriptionIsCurrent)
  const renewalRequired =
    verifiedSubscription !== null &&
    isEndDateReached(verifiedSubscription.endDate)
  const formatSubscriptionDate = (date: string) => {
    const parsedDate = new Date(date)
    if (Number.isNaN(parsedDate.getTime())) return ''
    return new Intl.DateTimeFormat('fr-FR').format(parsedDate)
  }
  useBodyScrollLock(true)

  const submitRedemption = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const amount = Number(redeemAmount)
    if (!Number.isInteger(amount) || amount < 100) {
      recordDiagnostic('failed-action', 'Creator payout validation failed: the amount is below the minimum.')
      setRedeemMessage(text.minError)
      return
    }
    if (amount > availableCoins) {
      recordDiagnostic('failed-action', 'Creator payout blocked: insufficient coin balance.')
      setRedeemMessage(text.balanceError)
      return
    }
    if (!redeemValue.trim()) {
      recordDiagnostic('failed-action', 'Creator payout validation failed: payout details are missing.')
      setRedeemMessage(text.detailsError)
      return
    }
    if (!onSpendCoins(amount)) {
      recordDiagnostic('failed-action', 'Creator payout blocked: coin spending was declined.')
      return
    }

    setRedeemMessage(
      text.redemptionNotice
        .replace('{amount}', amount.toString())
        .replace('{tnd}', formatCreatorPayout(amount)),
    )
    setRedeemValue('')
    setRedeemAmount('')
  }

  const upgrade = selectedUpgrade
    ? {
        cost: 150,
        benefits: upgradeCopy[locale].benefits,
        title: upgradeCopy[locale].verifiedBadge,
      }
    : null

  const activateUpgrade = () => {
    if (!selectedUpgrade || !upgrade || (subscriptionIsCurrent && !renewalRequired)) return
    if (!onSpendCoins(upgrade.cost)) {
      setUpgradeMessage(upgradeCopy[locale].insufficient)
      return
    }
    onVerifiedSubscribe()
    setUpgradeMessage(upgradeCopy[locale].subscriptionActive)
  }

  const submitCoinCheckout = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!checkoutPackage) return
    const expiryMatch = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(cardExpiry)
    const expiryValid = Boolean(expiryMatch) && (
      Number(expiryMatch?.[2]) > new Date().getFullYear() % 100 ||
      (
        Number(expiryMatch?.[2]) === new Date().getFullYear() % 100 &&
        Number(expiryMatch?.[1]) >= new Date().getMonth() + 1
      )
    )
    const isPaymentValid = paymentMethod === 'd17'
      ? isValidTunisianPhone(paymentPhone)
      : /^\d{16}$/.test(cardNumber.replace(/\D/g, '')) &&
        expiryValid &&
        Number(cardCvv) >= 100 &&
        Number(cardCvv) <= 9999
    if (!isPaymentValid) {
      recordDiagnostic('failed-action', 'Coin checkout validation failed.')
      setCheckoutError(upgradeCopy[locale].checkoutError)
      return
    }

    onBuyCoins(checkoutPackage.coins)
    setNotice(
      upgradeCopy[locale].checkoutComplete.replace(
        '{amount}',
        checkoutPackage.coins.toLocaleString(),
      ),
    )
    setCheckoutPackage(null)
    setPaymentPhone('')
    setCardNumber('')
    setCardExpiry('')
    setCardCvv('')
    setCheckoutError('')
  }

  return (
    <div
      className="fixed inset-0 z-50 grid w-full max-w-full place-items-center overflow-x-clip overflow-y-auto bg-black/60 p-0 backdrop-blur-sm sm:p-5"
      dir="ltr"
      onClick={onClose}
    >
      <section
        aria-labelledby="settings-title"
        aria-modal="true"
        className="my-auto flex h-full max-h-[100dvh] w-full min-w-0 max-w-full flex-col overflow-hidden border border-[var(--app-border)] bg-[var(--app-background)] shadow-2xl sm:h-auto sm:max-h-[90dvh] sm:max-w-4xl sm:rounded-2xl"
        dir="ltr"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <header className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--app-border)] px-3 py-4 sm:px-6">
          <div>
            <p className="text-left text-xs font-semibold uppercase tracking-[0.16em] text-[#3B82F6]" dir="ltr">
              {text.yourAccount}
            </p>
            <h2 className="mt-1 text-left text-xl font-bold" dir="ltr" id="settings-title">
              {text.title}
            </h2>
          </div>
          <button
            aria-label={text.close}
            className="grid size-10 place-items-center rounded-full text-[var(--app-muted)] transition hover:bg-[var(--app-surface)] hover:text-[var(--app-text)]"
            onClick={onClose}
            type="button"
          >
            <X size={19} />
          </button>
        </header>

        <div className="grid min-h-0 min-w-0 flex-1 md:grid-cols-[200px_1fr]" dir="ltr">
          <nav
            aria-label={text.sections}
            className="flex min-w-0 w-full max-w-full gap-2 overflow-x-auto border-b border-[var(--app-border)] p-3 md:flex-col md:border-b-0 md:border-r md:p-4"
            dir="ltr"
          >
            <button
              aria-current={section === 'preferences' ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${section === 'preferences' ? 'bg-[#3B82F6]/12 text-[#3B82F6]' : 'text-[var(--app-muted)] hover:bg-[var(--app-surface)] hover:text-[var(--app-text)]'}`}
              onClick={() => setSection('preferences')}
              type="button"
            >
              <CreditCard size={17} />
              {text.preferencesTab}
            </button>
            {businessActive && (
              <button
                className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[var(--app-muted)] transition hover:bg-[var(--app-surface)] hover:text-[var(--app-text)]"
                onClick={onOpenStore}
                type="button"
              >
                <Store size={17} />
                {text.openStore}
              </button>
            )}
            <button
              aria-current={section === 'coins' ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${section === 'coins' ? 'bg-[#3B82F6]/12 text-[#3B82F6]' : 'text-[var(--app-muted)] hover:bg-[var(--app-surface)] hover:text-[var(--app-text)]'}`}
              onClick={() => setSection('coins')}
              type="button"
            >
              <Coins size={17} />
              {text.coinsTab}
            </button>
            <button
              aria-current={section === 'rewards' ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${section === 'rewards' ? 'bg-[#3B82F6]/12 text-[#3B82F6]' : 'text-[var(--app-muted)] hover:bg-[var(--app-surface)] hover:text-[var(--app-text)]'}`}
              onClick={() => setSection('rewards')}
              type="button"
            >
              <Wallet size={17} />
              {text.rewardsTab}
            </button>
            <div className="hidden flex-1 md:block" />
          </nav>

          <div className="min-h-0 min-w-0 overflow-y-auto overflow-x-clip p-3 sm:p-6" dir="ltr">
            {section === 'preferences' ? (
              <div className="space-y-5">
                <section className={cardClass}>
                  <h3 className="text-left font-semibold" dir="ltr">{text.preferencesTitle}</h3>
                  <p className="mt-1 text-left text-sm text-[var(--app-muted)]" dir="ltr">
                    {text.preferencesDescription}
                  </p>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <label className="text-left text-sm font-medium" dir="ltr">
                      {text.language}
                      <select
                        className="mt-2 min-h-11 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-background)] px-3 text-sm outline-none focus:border-[#3B82F6]"
                        dir="ltr"
                        onChange={(event) =>
                          onLocaleChange(event.target.value as Locale)
                        }
                        value={locale}
                      >
                        <option value="EN">English</option>
                        <option value="FR">Français</option>
                        <option value="AR">العربية</option>
                      </select>
                    </label>
                    <div className="text-left text-sm font-medium" dir="ltr">
                      {text.appearance}
                      <button
                        className={`${secondaryButtonClass} mt-2 w-full`}
                        onClick={() =>
                          onThemeChange(theme === 'dark' ? 'light' : 'dark')
                        }
                        type="button"
                      >
                        {theme === 'dark' ? (
                          <Sun size={16} />
                        ) : (
                          <Moon size={16} />
                        )}
                        {theme === 'dark' ? text.lightMode : text.darkMode}
                      </button>
                    </div>
                  </div>
                  {isSuperAdmin && (
                    <button
                      className={`${secondaryButtonClass} mt-5 w-full`}
                      onClick={() => {
                        if (isSuperAdmin) setIsAdminDashboardOpen(true)
                      }}
                      type="button"
                    >
                      <Zap size={16} />
                      {text.adminDiagnostics}
                    </button>
                  )}
                </section>

                <section className={cardClass}>
                  <h3 className="text-left font-semibold" dir="ltr">{text.legal}</h3>
                  <div className="mt-3 divide-y divide-[var(--app-border)]">
                    {(
                      [
                        ['terms', copy.terms, '#terms'],
                        ['privacy', copy.privacy, '#privacy'],
                        ['support', copy.help, 'mailto:support@nextera.tn'],
                      ] as const
                    ).map(([kind, label, href]) => (
                      <a
                        className="flex w-full items-center justify-between py-3 text-left text-sm text-[var(--app-muted)] transition hover:text-[#3B82F6]"
                        href={href}
                        key={kind}
                        onClick={(event) => {
                          if (kind === 'support') return
                          event.preventDefault()
                          setActiveLegal(kind)
                        }}
                      >
                        <span className="text-left" dir="ltr">{label}</span>
                        <ChevronRight size={16} />
                      </a>
                    ))}
                  </div>
                </section>
                <button
                  className="flex min-h-11 w-full items-center gap-3 rounded-xl px-4 text-left text-sm font-semibold text-red-400 transition hover:bg-red-500/10"
                  onClick={onLogout}
                  type="button"
                >
                  <LogOut size={17} />
                  <span className="text-left" dir="ltr">{text.logout}</span>
                </button>
                {notice && (
                  <p
                    className="rounded-xl border border-[#3B82F6]/25 bg-[#3B82F6]/10 px-4 py-3 text-sm text-[var(--app-text)]"
                    role="status"
                  >
                    {notice}
                  </p>
                )}
              </div>
            ) : section === 'coins' ? (
              <div className="space-y-5">
                <div>
                  <p className="text-left text-xs font-semibold uppercase tracking-[0.16em] text-[#3B82F6]" dir="ltr">
                    {text.growthEyebrow}
                  </p>
                  <h3 className="mt-1 text-left text-2xl font-bold" dir="ltr">
                    {text.coinsTitle}
                  </h3>
                  <p className="mt-2 text-left text-sm text-[var(--app-muted)]" dir="ltr">
                    {text.coinsDescription}
                  </p>
                </div>

                <section className={cardClass}>
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-11 place-items-center rounded-xl bg-[#3B82F6]/12 text-[#3B82F6]">
                        <Wallet size={21} />
                      </span>
                      <div className="min-w-0">
                        <h4 className="text-left font-semibold">{text.wallet}</h4>
                        <p className="text-xs text-[var(--app-muted)]">
                          1 {common.coin} = 0.100 {common.tnd}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-500">
                      {text.testWallet}
                    </span>
                  </div>
                  <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
                    <WalletBalance label={text.available} coinsLabel={common.coins} amount={availableCoins} />
                    <WalletBalance label={text.pending} coinsLabel={common.coins} amount={pendingCoins} />
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3" ref={coinPackagesRef}>
                    {[
                      { name: 'Pack Découverte', coins: 100, price: 10, detail: '' },
                      { name: 'Pack Populaire (Best Value)', coins: 500, price: 48, detail: locale === 'FR' ? 'Économisez 2 TND' : locale === 'AR' ? 'وفّر 2 TND' : 'Save 2 TND' },
                      { name: 'Pack VIP', coins: 1000, price: 97, detail: locale === 'FR' ? 'Économisez 3 TND' : locale === 'AR' ? 'وفّر 3 TND' : 'Save 3 TND' },
                    ].map((pack, index) => (
                      <button className={`rounded-xl border p-4 text-left transition hover:border-[#3B82F6] ${index === 1 ? 'border-[#3B82F6] bg-[#3B82F6]/10' : 'border-[var(--app-border)] bg-[var(--app-background)]'}`} key={pack.coins} onClick={() => { setCheckoutPackage(pack); setCheckoutError('') }} type="button">
                        <span className="block text-xs font-semibold text-[var(--app-muted)]">{pack.name}{index === 1 ? ' · Best Value' : ''}</span>
                        <span className="mt-2 block text-lg font-bold">{pack.coins.toLocaleString()} {common.coins}</span>
                        <span className="mt-1 block text-sm font-semibold text-[#3B82F6]">{pack.price.toFixed(0)} DT</span>
                        {pack.detail && <span className="mt-1 block text-xs text-emerald-500">{pack.detail}</span>}
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      className={secondaryButtonClass}
                      disabled={pendingCoins < 1}
                      onClick={() => {
                        onReleaseCoins()
                        setNotice(text.releaseNotice)
                      }}
                      type="button"
                    >
                      <ArrowDownToLine size={16} />
                      {text.released}
                    </button>
                  </div>
                </section>

                <section className={cardClass}>
                  <h4 className="text-left font-semibold">{text.growProfile}</h4>
                  <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="rounded-xl bg-[var(--app-background)] p-4">
                      <BadgeCheck className="text-[#3B82F6]" size={20} />
                      <h5 className="mt-3 text-left font-semibold">{upgradeCopy[locale].verifiedBadge}</h5>
                      <p className="mt-1 text-left text-sm text-[var(--app-muted)]">{upgradeCopy[locale].verifiedPrice}</p>
                      <button
                        className="mt-3 min-h-10 rounded-lg border border-[#3B82F6]/50 px-3 text-sm font-semibold text-[#3B82F6]"
                        onClick={() => {
                          setSelectedUpgrade('verified')
                          setUpgradeMessage('')
                        }}
                        type="button"
                      >
                        {upgradeCopy[locale].seeMore}
                      </button>
                    </div>
                    <div className="rounded-xl bg-[var(--app-background)] p-4">
                      <div className="flex items-start gap-3">
                        <BriefcaseBusiness className="mt-0.5 shrink-0 text-[#3B82F6]" size={20} />
                        <div className="min-w-0 flex-1">
                          <h5 className="text-left font-semibold">{upgradeCopy[locale].businessFree}</h5>
                          <p className="mt-1 text-left text-sm text-[var(--app-muted)]">
                            {upgradeCopy[locale].businessDescription}
                          </p>
                        </div>
                      </div>
                      <button
                        aria-pressed={businessActive}
                        className={`mt-4 min-h-10 rounded-lg px-3 text-sm font-semibold ${businessActive ? 'bg-emerald-500/10 text-emerald-500' : 'bg-[#3B82F6] text-white'}`}
                        onClick={() => onBusinessModeChange(!businessActive)}
                        type="button"
                      >
                        {businessActive ? upgradeCopy[locale].businessOn : upgradeCopy[locale].businessOff}
                      </button>
                    </div>
                  </div>
                </section>

                <section className={cardClass}>
                  <h4 className="text-left font-semibold">{upgradeCopy[locale].history}</h4>
                  {subscriptionHistory.length === 0 ? (
                    <p className="mt-3 text-sm text-[var(--app-muted)]">
                      {upgradeCopy[locale].emptyHistory}
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-3">
                      {[...subscriptionHistory].reverse().map((entry) => {
                        const entryActive = !isEndDateReached(entry.endDate)
                        return (
                          <li
                            className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--app-background)] p-3 text-sm"
                            key={entry.id}
                          >
                            <span className="min-w-0">
                              {formatSubscriptionDate(entry.startDate)} – {formatSubscriptionDate(entry.endDate)}
                            </span>
                            <span className={entryActive ? 'text-emerald-500' : 'text-[var(--app-muted)]'}>
                              {entryActive ? upgradeCopy[locale].statusActive : upgradeCopy[locale].statusExpired}
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </section>

                <section className={cardClass}>
                  <div className="flex items-center gap-2">
                    <Zap className="text-[#3B82F6]" size={19} />
                    <h4 className="text-left font-semibold">{text.booster}</h4>
                  </div>
                  <p className="mt-1 text-left text-sm text-[var(--app-muted)]">
                    {text.boosterDescription}
                  </p>
                  <button className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#3B82F6] px-4 text-sm font-semibold text-white transition hover:bg-blue-500" onClick={() => {
                    const post = posts[0]
                    if (post) onOpenBoost?.(post.id)
                  }} type="button"><Zap size={16} />{text.booster}</button>
                </section>

                {notice && (
                  <p
                    className="rounded-xl border border-[#3B82F6]/25 bg-[#3B82F6]/10 px-4 py-3 text-sm text-[var(--app-text)]"
                    role="status"
                  >
                    {notice}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#3B82F6]">
                    {text.creatorProgram}
                  </p>
                  <h3 className="mt-1 text-left text-2xl font-bold">{text.rewardsTitle}</h3>
                  <p className="mt-2 text-left text-sm text-[var(--app-muted)]">
                    {text.rewardsDescription}
                  </p>
                </div>
                <section className={cardClass}>
                  <div className="space-y-5">
                    <EligibilityStatus
                      completed={!businessActive}
                      label={text.personalAccount}
                      status={businessActive ? text.businessAccount : text.personalAccountReady}
                    />
                    <ProgressMetric label={ui.profile.followers} current={followers} target={1000} />
                    <ProgressMetric label={text.totalLikes} current={totalLikes} target={10000} />
                    <div className="space-y-3">
                      <EligibilityStatus
                        completed={!requireVerifiedForRewards || subscriptionIsCurrent}
                        label={text.verifiedRequirement}
                        status={
                          !requireVerifiedForRewards
                            ? text.notRequired
                            : subscriptionIsCurrent
                              ? text.badgeActive
                              : text.badgeRequired
                        }
                      />
                      {requireVerifiedForRewards && !subscriptionIsCurrent && (
                        <button
                          className={`${secondaryButtonClass} w-full`}
                          onClick={() => {
                            setUpgradeMessage('')
                            setSelectedUpgrade('verified')
                          }}
                          type="button"
                        >
                          <BadgeCheck size={16} />
                          {text.getVerified}
                        </button>
                      )}
                    </div>
                  </div>
                  {businessActive && (
                    <p className="mt-5 rounded-xl border border-[#3B82F6]/25 bg-[#3B82F6]/10 p-4 text-left text-sm leading-6 text-[var(--app-muted)]" role="status">
                      {text.businessRewardsNotice}
                    </p>
                  )}
                  {isRewardsEligible ? (
                    <div className="mt-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--app-background)] p-4">
                        <div>
                          <p className="text-left text-xs text-[var(--app-muted)]">{text.dynamicPool}</p>
                          <p className="mt-1 text-left text-xl font-bold">{creatorPoolCoins.toLocaleString()} {common.coins}</p>
                        </div>
                        <span className="size-3 rounded-full bg-emerald-500" aria-hidden="true" />
                      </div>
                      <div className="space-y-2 rounded-xl bg-[var(--app-background)] p-4 text-left text-sm">
                        <p className="font-semibold">{text.viewRewardRate}</p>
                        <p className="text-[var(--app-muted)]">{text.giftRewardRate}</p>
                        <p className="text-[var(--app-muted)]">{text.payoutMinimum}</p>
                      </div>
                      <button
                        className="min-h-11 w-full rounded-xl bg-[#3B82F6] px-4 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-45"
                        disabled={availableCoins < 100}
                        onClick={() => {
                          setShowRedeem(true)
                          setRedeemMessage('')
                        }}
                        type="button"
                      >
                        {text.redeem}
                      </button>
                    </div>
                  ) : (
                    <p className="mt-5 rounded-xl bg-[var(--app-background)] p-4 text-left text-sm leading-6 text-[var(--app-muted)]">
                      {text.keepGrowing}
                    </p>
                  )}
                </section>
                {notice && (
                  <p
                    className="rounded-xl border border-[#3B82F6]/25 bg-[#3B82F6]/10 px-4 py-3 text-sm text-[var(--app-text)]"
                    role="status"
                  >
                    {notice}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {selectedUpgrade && upgrade && (
        <div
          className="fixed inset-0 z-[70] grid w-full max-w-full place-items-end overflow-x-clip bg-black/70 p-0 sm:place-items-center sm:p-6"
          onClick={() => setSelectedUpgrade(null)}
        >
          <section
            aria-labelledby="upgrade-details-title"
            aria-modal="true"
            className="w-full max-w-full overflow-x-clip overflow-y-auto rounded-t-2xl border border-[var(--app-border)] bg-[var(--app-background)] p-3 shadow-2xl sm:max-h-[90dvh] sm:max-w-xl sm:rounded-2xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <header className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-bold" id="upgrade-details-title" dir="auto">
                  {upgrade.title}
                </h2>
                <p className="mt-1 text-sm text-[var(--app-muted)]" dir="ltr">
                  {upgradeCopy[locale].verifiedPrice}
                </p>
              </div>
              <button
                aria-label={text.close}
                className="grid size-11 shrink-0 place-items-center rounded-full text-[var(--app-muted)] hover:bg-[var(--app-surface)]"
                onClick={() => setSelectedUpgrade(null)}
                type="button"
              >
                <X size={18} />
              </button>
            </header>
            <ul className="mt-5 space-y-3">
              {upgrade.benefits.map((benefit) => (
                <li className="flex gap-3 text-sm leading-6" dir="auto" key={benefit}>
                  <BadgeCheck className="mt-0.5 shrink-0 text-[#3B82F6]" size={17} />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4">
              <p className="text-xs font-semibold text-[var(--app-muted)]" dir="auto">
                {upgradeCopy[locale].balance}
              </p>
              <p className="mt-1 text-lg font-bold" dir="ltr">
                {availableCoins.toLocaleString()} {common.coins}
              </p>
            </div>
            {subscriptionIsCurrent && verifiedSubscription && (
              <p className="mt-4 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-500" role="status">
                {upgradeCopy[locale].subscriptionActive}{' '}
                {formatSubscriptionDate(verifiedSubscription.startDate)} {upgradeCopy[locale].dateSeparator}{' '}
                {formatSubscriptionDate(verifiedSubscription.endDate)}
              </p>
            )}
            {renewalRequired && (
              <p className="mt-4 rounded-xl bg-amber-500/10 p-3 text-sm text-amber-400" role="status">
                {upgradeCopy[locale].renewalNotice}
              </p>
            )}
            {(!subscriptionIsCurrent || renewalRequired) && (
              <button
                className="mt-4 min-h-11 w-full rounded-xl bg-[#3B82F6] px-4 text-sm font-semibold text-white transition hover:bg-blue-500"
                onClick={activateUpgrade}
                type="button"
              >
                {renewalRequired ? upgradeCopy[locale].renew : upgradeCopy[locale].buyOffer}
              </button>
            )}
            {(!subscriptionIsCurrent || renewalRequired) && availableCoins < upgrade.cost && (
              <>
                <p className="mt-3 rounded-xl bg-amber-500/10 p-3 text-sm font-semibold text-amber-400" role="status">
                  {upgradeCopy[locale].insufficient}
                </p>
                <button
                  className="mt-3 min-h-11 w-full rounded-xl border border-[#3B82F6] px-4 text-sm font-semibold text-[#3B82F6] transition hover:bg-[#3B82F6]/10"
                  onClick={() => {
                    setSelectedUpgrade(null)
                    setUpgradeMessage('')
                    setNotice('')
                    setSection('coins')
                    window.requestAnimationFrame(() =>
                      coinPackagesRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start',
                      }),
                    )
                  }}
                  type="button"
                >
                  {upgradeCopy[locale].recharge}
                </button>
              </>
            )}
            {upgradeMessage && (
              <p
                className={`mt-3 text-sm ${upgradeMessage === upgradeCopy[locale].insufficient ? 'text-amber-400' : 'text-emerald-500'}`}
                role="status"
              >
                {upgradeMessage}
              </p>
            )}
          </section>
        </div>
      )}

      {checkoutPackage && (
        <div
          className="fixed inset-0 z-[80] grid w-full max-w-full place-items-center overflow-x-clip overflow-y-auto bg-black/70 p-3 sm:p-6"
          onClick={() => setCheckoutPackage(null)}
        >
          <section
            aria-labelledby="coin-checkout-title"
            aria-modal="true"
            className="my-auto w-full max-w-md rounded-2xl border border-[var(--app-border)] bg-[var(--app-background)] p-3 shadow-2xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <header className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold" id="coin-checkout-title">
                  {upgradeCopy[locale].checkoutTitle}
                </h2>
                <p className="mt-1 text-sm text-[var(--app-muted)]">
                  {checkoutPackage.coins.toLocaleString()} {common.coins} · {checkoutPackage.price.toFixed(0)} DT
                </p>
              </div>
              <button
                aria-label={text.close}
                className="grid size-9 shrink-0 place-items-center rounded-full text-[var(--app-muted)] hover:bg-[var(--app-surface)]"
                onClick={() => setCheckoutPackage(null)}
                type="button"
              >
                <X size={18} />
              </button>
            </header>
            <p className="mt-4 rounded-lg bg-amber-500/10 p-3 text-xs text-amber-400">
              {upgradeCopy[locale].checkoutDisclaimer}
            </p>
            <form className="mt-5 space-y-4" onSubmit={submitCoinCheckout}>
              <div className="grid grid-cols-2 gap-2">
                {(['d17', 'card'] as const).map((method) => (
                  <button
                    aria-pressed={paymentMethod === method}
                    className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold ${paymentMethod === method ? 'border-[#3B82F6] bg-[#3B82F6]/10 text-[#3B82F6]' : 'border-[var(--app-border)] text-[var(--app-muted)]'}`}
                    key={method}
                    onClick={() => {
                      setPaymentMethod(method)
                      setCheckoutError('')
                    }}
                    type="button"
                  >
                    {method === 'd17' ? <Wallet size={16} /> : <CreditCard size={16} />}
                    {method === 'd17' ? upgradeCopy[locale].d17 : upgradeCopy[locale].card}
                  </button>
                ))}
              </div>
              {paymentMethod === 'd17' ? (
                <label className="block text-sm font-medium">
                  {upgradeCopy[locale].paymentAccount}
                  <input
                    autoComplete="tel-national"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm outline-none focus:border-[#3B82F6]"
                    inputMode="numeric"
                    maxLength={8}
                    onChange={(event) => {
                      setPaymentPhone(event.target.value.replace(/\D/g, '').slice(0, 8))
                      setCheckoutError('')
                    }}
                    placeholder="2XXXXXXXX"
                    required
                    value={paymentPhone}
                  />
                </label>
              ) : (
                <>
                  <label className="block text-sm font-medium">
                    {upgradeCopy[locale].cardNumber}
                    <input
                      autoComplete="cc-number"
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm outline-none focus:border-[#3B82F6]"
                      inputMode="numeric"
                      maxLength={19}
                      onChange={(event) => {
                        setCardNumber(event.target.value.replace(/\D/g, '').slice(0, 16))
                        setCheckoutError('')
                      }}
                      required
                      value={cardNumber}
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block text-sm font-medium">
                      {upgradeCopy[locale].expiry}
                      <input
                        autoComplete="cc-exp"
                        className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm outline-none focus:border-[#3B82F6]"
                        maxLength={5}
                        onChange={(event) => {
                          setCardExpiry(event.target.value.replace(/[^\d/]/g, '').slice(0, 5))
                          setCheckoutError('')
                        }}
                        placeholder="MM/YY"
                        required
                        value={cardExpiry}
                      />
                    </label>
                    <label className="block text-sm font-medium">
                      {upgradeCopy[locale].cvv}
                      <input
                        autoComplete="cc-csc"
                        className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm outline-none focus:border-[#3B82F6]"
                        inputMode="numeric"
                        maxLength={4}
                        onChange={(event) => {
                          setCardCvv(event.target.value.replace(/\D/g, '').slice(0, 4))
                          setCheckoutError('')
                        }}
                        required
                        value={cardCvv}
                      />
                    </label>
                  </div>
                </>
              )}
              {checkoutError && (
                <p className="text-sm text-rose-400" role="alert">{checkoutError}</p>
              )}
              <button
                className="min-h-11 w-full rounded-xl bg-[#3B82F6] px-4 text-sm font-semibold text-white"
                type="submit"
              >
                {upgradeCopy[locale].pay}
              </button>
            </form>
          </section>
        </div>
      )}

      {showRedeem && (
        <div
          className="fixed inset-0 z-[60] grid w-full max-w-full place-items-center overflow-x-clip bg-black/65 p-3 sm:p-6"
          onClick={() => setShowRedeem(false)}
        >
          <section
            aria-labelledby="redeem-title"
            aria-modal="true"
            className="max-h-[90dvh] w-full max-w-full overflow-x-clip overflow-y-auto rounded-2xl border border-[var(--app-border)] bg-[var(--app-background)] p-3 shadow-2xl sm:max-w-md sm:rounded-3xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-left text-xs font-semibold uppercase tracking-[0.14em] text-[#3B82F6]">
                  {text.payout}
                </p>
                <h3 className="mt-1 text-left text-xl font-bold" id="redeem-title">
                  {text.redeemTitle}
                </h3>
              </div>
              <button
                aria-label={text.closeRedeem}
                className="text-[var(--app-muted)] hover:text-[var(--app-text)]"
                onClick={() => setShowRedeem(false)}
                type="button"
              >
                <X size={19} />
              </button>
            </div>
            <p className="mt-2 text-sm text-[var(--app-muted)]">
              {text.minimum.replace('{amount}', availableCoins.toLocaleString())}
            </p>
            <form className="mt-5 space-y-4" onSubmit={submitRedemption}>
              <div className="grid grid-cols-2 rounded-xl bg-[var(--app-surface)] p-1">
                {(['d17', 'rib'] as const).map((method) => (
                  <button
                    aria-pressed={redeemMethod === method}
                    className={`rounded-lg py-2 text-sm font-semibold ${redeemMethod === method ? 'bg-[#3B82F6] text-white' : 'text-[var(--app-muted)]'}`}
                    key={method}
                    onClick={() => setRedeemMethod(method)}
                    type="button"
                  >
                    {method === 'd17' ? text.d17Phone : text.bankRib}
                  </button>
                ))}
              </div>
              <label className="block text-sm font-medium">
                {redeemMethod === 'd17' ? text.d17Number : text.ribLabel}
                <input
                  autoComplete="off"
                  className="mt-2 min-h-11 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm outline-none focus:border-[#3B82F6]"
                  dir="ltr"
                  maxLength={64}
                  onChange={(event) => setRedeemValue(sanitizeUserInput(event.target.value, 64))}
                  placeholder={
                    redeemMethod === 'd17'
                      ? '+216 XX XXX XXX'
                      : text.ribPlaceholder
                  }
                  required
                  value={redeemValue}
                />
              </label>
              <label className="block text-sm font-medium">
                {text.coinAmount}
                <input
                  className="mt-2 min-h-11 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm outline-none focus:border-[#3B82F6]"
                  min="100"
                  onChange={(event) => setRedeemAmount(event.target.value)}
                  placeholder="100"
                  required
                  type="number"
                  value={redeemAmount}
                />
              </label>
              <p className="text-xs text-[var(--app-muted)]">
                {text.approximate.replace('{amount}', formatCreatorPayout(Number(redeemAmount) || 0))}
              </p>
              {redeemMessage && (
                <p className="text-sm text-[var(--app-muted)]" role="status">
                  {redeemMessage}
                </p>
              )}
              <button
                className="min-h-11 w-full rounded-xl bg-[#3B82F6] px-4 text-sm font-semibold text-white hover:bg-blue-500"
                type="submit"
              >
                {text.requestPayout}
              </button>
            </form>
          </section>
        </div>
      )}
      {activeLegal && (
        <div
          className="fixed inset-0 z-[70] grid w-full max-w-full place-items-center overflow-x-clip bg-black/65 p-3 sm:p-6"
          onClick={() => setActiveLegal(null)}
        >
          <section
            aria-labelledby="legal-title"
            aria-modal="true"
            className="max-h-[85dvh] w-full max-w-full overflow-x-clip overflow-y-auto rounded-2xl border border-[var(--app-border)] bg-[var(--app-background)] p-3 shadow-2xl sm:max-w-2xl sm:rounded-3xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold" id="legal-title">
                  {copy.modals[activeLegal].title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-[var(--app-muted)]">
                  {copy.modals[activeLegal].intro}
                </p>
              </div>
              <button
                aria-label={copy.close}
                className="shrink-0 rounded-full p-2 text-[var(--app-muted)] hover:bg-[var(--app-surface)] hover:text-[var(--app-text)]"
                onClick={() => setActiveLegal(null)}
                type="button"
              >
                <X size={18} />
              </button>
            </div>
            {copy.modals[activeLegal].draftNote && (
              <p className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs leading-5 text-[var(--app-muted)]">
                {copy.modals[activeLegal].draftNote}
              </p>
            )}
            <div className="mt-6 space-y-5">
              {copy.modals[activeLegal].sections.map((item) => (
                <section key={item.heading}>
                  <h4 className="text-sm font-semibold">{item.heading}</h4>
                  <p className="mt-1 text-sm leading-6 text-[var(--app-muted)]">
                    {item.body}
                  </p>
                </section>
              ))}
            </div>
          </section>
        </div>
      )}
      {isSuperAdmin && isAdminDashboardOpen && (
        <SuperAdminDashboard
          coinBalances={coinBalances}
          locale={locale}
          requireVerifiedForRewards={requireVerifiedForRewards}
          onClose={() => setIsAdminDashboardOpen(false)}
          onCoinTopUp={onAdminCoinTopUp}
          onRequireVerifiedForRewardsChange={onRequireVerifiedForRewardsChange}
          onResolveReport={onResolveModerationReport}
          reports={moderationReports}
          users={betaUsers}
        />
      )}
    </div>
  )
}

function WalletBalance({
  amount,
  coinsLabel,
  label,
}: {
  amount: number
  coinsLabel: string
  label: string
}) {
  return (
    <div className="rounded-xl bg-[var(--app-background)] p-4" dir="ltr">
      <p className="text-left text-xs text-[var(--app-muted)]">{label}</p>
      <p className="mt-1 text-left text-lg font-bold">
        {amount.toLocaleString()} {coinsLabel}
      </p>
    </div>
  )
}

function EligibilityStatus({
  completed,
  label,
  status,
}: {
  completed: boolean
  label: string
  status: string
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 text-sm" dir="ltr">
      <span className="font-medium">{label}</span>
      <span className={`inline-flex items-center gap-1.5 ${completed ? 'text-[#3B82F6]' : 'text-[var(--app-muted)]'}`}>
        {completed ? <BadgeCheck aria-hidden="true" size={16} /> : <X aria-hidden="true" size={15} />}
        {status}
      </span>
    </div>
  )
}

function ProgressMetric({
  current,
  label,
  target,
}: {
  current: number
  label: string
  target: number
}) {
  const progress = Math.min((current / target) * 100, 100)

  return (
    <div>
      <div className="mb-2 flex justify-between gap-3 text-left text-sm" dir="ltr">
        <span className="font-medium">{label}</span>
        <span className="text-[var(--app-muted)]">
          {current.toLocaleString()} / {target.toLocaleString()}
        </span>
      </div>
      <div
        aria-label={label}
        aria-valuemax={target}
        aria-valuemin={0}
        aria-valuenow={current}
        className="h-2 overflow-hidden rounded-full bg-[var(--app-background)]"
        role="progressbar"
      >
        <div
          className="h-full rounded-full bg-[#3B82F6] transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  )
}

export default SettingsModal
