import { useState } from 'react'
import { Coins, Rocket, Wallet, X } from 'lucide-react'
import type { Locale } from '../pages/authContent'
import type { PostItem } from '../data/feedMockData'
import { currentFeedUser } from '../data/feedMockData'
import { TUNISIAN_WILAYAS } from '../data/tunisiaData'
import { useBodyScrollLock } from '../hooks/useBodyScrollLock'

const copy = {
  EN: { title: 'Boost your post', subtitle: 'Choose a goal and audience tier.', post: 'Post', goal: 'Campaign goal', views: 'More Views', engagement: 'More Engagement', store: 'Store Visits', reach: 'Reach', estimate: 'Estimated views', interactions: 'Expected interactions', balance: 'Available balance', launch: 'Launch boost', topUp: 'Recharge your balance', insufficient: 'Not enough Coins for this tier.', close: 'Close booster', promoted: 'Your post is now sponsored.', wilaya: 'Target Tunisian Governorate', wholeCountry: 'All Tunisia' },
  FR: { title: 'Booster votre publication', subtitle: 'Choisissez un objectif et une portée.', post: 'Publication', goal: 'Objectif de campagne', views: 'Plus de vues', engagement: 'Plus d’interactions', store: 'Visites boutique', reach: 'Portée', estimate: 'Vues estimées', interactions: 'Interactions prévues', balance: 'Solde disponible', launch: 'Lancer le boost', topUp: 'Recharger votre solde', insufficient: 'Solde insuffisant pour ce niveau.', close: 'Fermer le booster', promoted: 'Votre publication est maintenant sponsorisée.', wilaya: 'Gouvernorat ciblé', wholeCountry: 'Toute la Tunisie' },
  AR: { title: 'روّج منشورك', subtitle: 'اختر الهدف ومستوى الوصول.', post: 'المنشور', goal: 'هدف الحملة', views: 'مشاهدات أكثر', engagement: 'تفاعل أكثر', store: 'زيارات المتجر', reach: 'الوصول', estimate: 'المشاهدات المتوقعة', interactions: 'التفاعلات المتوقعة', balance: 'الرصيد المتاح', launch: 'بدء الترويج', topUp: 'اشحن رصيدك', insufficient: 'الرصيد غير كافٍ لهذا المستوى.', close: 'إغلاق الترويج', promoted: 'أصبح منشورك ممولًا.', wilaya: 'الولاية المستهدفة', wholeCountry: 'كل تونس' },
} as const

const tiers = [
  { coins: 50, min: 900, max: 1400, engagements: 35 },
  { coins: 100, min: 1900, max: 3000, engagements: 80 },
  { coins: 200, min: 4200, max: 6800, engagements: 190 },
  { coins: 350, min: 7800, max: 12500, engagements: 360 },
  { coins: 500, min: 12000, max: 19000, engagements: 580 },
]

type BoostModalProps = {
  posts: PostItem[]
  initialPostId?: string
  locale: Locale
  theme: 'dark' | 'light'
  availableCoins: number
  onClose: () => void
  onSpendCoins: (amount: number) => boolean
  onBoost: (postId: string) => void
  onRecharge: () => void
}

function BoostModal({ posts, initialPostId, locale, theme, availableCoins, onClose, onSpendCoins, onBoost, onRecharge }: BoostModalProps) {
  const [postId, setPostId] = useState(initialPostId ?? posts[0]?.id ?? '')
  const [goal, setGoal] = useState<'views' | 'engagement' | 'store'>('views')
  const [tierIndex, setTierIndex] = useState(1)
  const [wilaya, setWilaya] = useState('all')
  const [message, setMessage] = useState('')
  const text = copy[locale]
  const selectClass = theme === 'dark'
    ? 'border-slate-700 bg-[#14171D] text-slate-100 [color-scheme:dark]'
    : 'border-slate-300 bg-white text-slate-900 [color-scheme:light]'
  const optionStyle = theme === 'dark'
    ? { backgroundColor: '#14171D', color: '#F8FAFC' }
    : { backgroundColor: '#FFFFFF', color: '#0F172A' }
  useBodyScrollLock(true)
  const tier = tiers[tierIndex]
  const hasBalance = availableCoins >= tier.coins
  const eligiblePosts = posts.filter((post) => post.author.id === currentFeedUser.id)

  const launch = () => {
    if (!postId || !hasBalance || !onSpendCoins(tier.coins)) return
    onBoost(postId)
    setMessage(text.promoted)
    window.setTimeout(onClose, 850)
  }

  return (
    <div className="app-shell fixed inset-0 z-[80] grid w-full max-w-[100vw] place-items-center overflow-x-hidden overflow-y-auto bg-black/65 p-4 backdrop-blur-sm" data-theme={theme} dir="ltr" onClick={onClose}>
      <section aria-labelledby="boost-title" aria-modal="true" className="my-auto max-h-[90dvh] w-full max-w-[100vw] overflow-y-auto rounded-2xl border border-[var(--app-border)] bg-[var(--app-background)] shadow-2xl sm:max-w-xl" dir="ltr" onClick={(event) => event.stopPropagation()} role="dialog">
        <header className="flex items-start justify-between border-b border-[var(--app-border)] px-5 py-5 sm:px-7">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#3B82F6]"><Rocket size={15} /> Nextera Ads</p>
            <h2 className="mt-2 text-xl font-bold" id="boost-title">{text.title}</h2>
            <p className="mt-1 text-sm text-[var(--app-muted)]">{text.subtitle}</p>
          </div>
          <button aria-label={text.close} className="grid size-9 place-items-center rounded-full text-[var(--app-muted)] hover:bg-[var(--app-surface)]" onClick={onClose} type="button"><X size={18} /></button>
        </header>
        <div className="space-y-5 p-5 sm:p-7">
          <label className="block text-sm font-semibold">{text.post}
            <select className={`mt-2 min-h-11 w-full rounded-lg border px-3 text-sm ${selectClass}`} onChange={(event) => setPostId(event.target.value)} style={optionStyle} value={postId}>
              {eligiblePosts.map((post) => <option key={post.id} style={optionStyle} value={post.id}>{post.caption.replace(/#\S+/g, '').trim().slice(0, 68)}</option>)}
            </select>
          </label>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">{text.goal}</legend>
            <div className="grid grid-cols-3 gap-2">
              {(['views', 'engagement', 'store'] as const).map((value) => (
                <button aria-pressed={goal === value} className={`min-h-11 rounded-lg border px-2 text-xs font-semibold transition sm:text-sm ${goal === value ? 'border-[#3B82F6] bg-[#3B82F6]/12 text-[#3B82F6]' : 'border-[var(--app-border)] text-[var(--app-muted)] hover:text-[var(--app-text)]'}`} key={value} onClick={() => setGoal(value)} type="button">{text[value]}</button>
              ))}
            </div>
          </fieldset>
          <label className="block text-sm font-semibold">{text.wilaya}
            <select className={`mt-2 min-h-11 w-full rounded-lg border px-3 text-sm ${selectClass}`} onChange={(event) => setWilaya(event.target.value)} style={optionStyle} value={wilaya}>
              <option style={optionStyle} value="all">{text.wholeCountry}</option>
              {TUNISIAN_WILAYAS.map((item) => <option key={item} style={optionStyle} value={item}>{item}</option>)}
            </select>
          </label>
          <section className="rounded-xl bg-[var(--app-surface)] p-4">
            <div className="flex items-center justify-between gap-3">
              <label className="text-sm font-semibold" htmlFor="boost-tier">{text.reach}</label>
              <span className="text-sm font-bold text-[#3B82F6]">{tier.coins} Coins</span>
            </div>
            <input className="mt-4 w-full accent-[#3B82F6]" id="boost-tier" max={tiers.length - 1} min="0" onChange={(event) => setTierIndex(Number(event.target.value))} step="1" type="range" value={tierIndex} />
            <div className="mt-1 flex justify-between text-[10px] text-[var(--app-muted)]"><span>50</span><span>500 Coins</span></div>
          </section>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[var(--app-border)] p-4"><p className="text-xs text-[var(--app-muted)]">{text.estimate}</p><p className="mt-1 text-lg font-bold">{tier.min.toLocaleString()} – {tier.max.toLocaleString()}</p></div>
            <div className="rounded-xl border border-[var(--app-border)] p-4"><p className="text-xs text-[var(--app-muted)]">{text.interactions}</p><p className="mt-1 text-lg font-bold">{Math.round(tier.engagements * (goal === 'engagement' ? 1.5 : goal === 'store' ? 0.8 : 1)).toLocaleString()}+</p></div>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[var(--app-border)] px-4 py-3 text-sm">
            <span className="flex items-center gap-2 text-[var(--app-muted)]"><Wallet size={16} />{text.balance} · {wilaya === 'all' ? text.wholeCountry : wilaya}</span>
            <span className="font-bold">{availableCoins.toLocaleString()} <Coins className="ml-1 inline text-[#3B82F6]" size={15} /></span>
          </div>
          {!hasBalance && <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-500">{text.insufficient}</p>}
          {message && <p className="text-sm text-emerald-500" role="status">{message}</p>}
          <button className="w-full py-1 text-sm font-semibold text-[#3B82F6] hover:underline" onClick={onRecharge} type="button">{text.topUp}</button>
          <button className="min-h-12 w-full rounded-lg bg-[#3B82F6] px-4 text-sm font-bold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-45" disabled={!hasBalance || !postId} onClick={launch} type="button">{text.launch}</button>
        </div>
      </section>
    </div>
  )
}

export default BoostModal
