import { Coins, Gift, X } from 'lucide-react'
import type { Locale } from '../pages/authContent'
import { useBodyScrollLock } from '../hooks/useBodyScrollLock'

const gifts = [
  { names: { EN: 'Tunisian Coffee', FR: 'Café Tunisien', AR: 'قهوة تونسية' }, icon: '☕', coins: 10 },
  { names: { EN: 'Rose', FR: 'Rose', AR: 'وردة' }, icon: '🌹', coins: 50 },
  { names: { EN: 'Star', FR: 'Étoile', AR: 'نجمة' }, icon: '⭐', coins: 150 },
  { names: { EN: 'Crown', FR: 'Couronne', AR: 'تاج' }, icon: '👑', coins: 300 },
  { names: { EN: 'Lion of Carthage', FR: 'Lion de Carthage', AR: 'أسد قرطاج' }, icon: '🦁', coins: 500 },
] as const

const copy = {
  EN: { title: 'Send a gift', balance: 'Your balance', recharge: 'Recharge your balance', close: 'Close gift picker' },
  FR: { title: 'Envoyer un cadeau', balance: 'Votre solde', recharge: 'Recharger votre solde', close: 'Fermer les cadeaux' },
  AR: { title: 'إرسال هدية', balance: 'رصيدك', recharge: 'اشحن رصيدك', close: 'إغلاق الهدايا' },
} as const

type SendGiftModalProps = {
  locale: Locale
  availableCoins: number
  onClose: () => void
  onSend: (coins: number) => void
  onRecharge: () => void
}

function SendGiftModal({ locale, availableCoins, onClose, onSend, onRecharge }: SendGiftModalProps) {
  useBodyScrollLock(true)
  const text = copy[locale]

  return (
    <div className="fixed inset-0 z-[70] grid w-full max-w-[100vw] place-items-center overflow-x-hidden overflow-y-auto bg-black/65 p-4 backdrop-blur-sm" onClick={onClose}>
      <section aria-labelledby="send-gift-title" aria-modal="true" className="my-auto max-h-[90dvh] w-full max-w-[100vw] overflow-y-auto rounded-2xl border border-[var(--app-border)] bg-[var(--app-background)] p-5 shadow-2xl sm:max-w-xl sm:p-7" onClick={(event) => event.stopPropagation()} role="dialog">
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#3B82F6]"><Gift size={15} />Nextera</p>
            <h2 className="mt-2 text-xl font-bold" id="send-gift-title">{text.title}</h2>
          </div>
          <button aria-label={text.close} className="grid size-9 place-items-center rounded-full text-[var(--app-muted)] hover:bg-[var(--app-surface)]" onClick={onClose} type="button"><X size={18} /></button>
        </header>
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-[var(--app-surface)] px-4 py-3 text-sm text-[var(--app-muted)]">
          {text.balance}<strong className="ml-auto text-[var(--app-text)]">{availableCoins.toLocaleString()} Coins <Coins className="ml-1 inline text-[#3B82F6]" size={15} /></strong>
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {gifts.map((gift) => <button className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 text-left transition hover:border-[#3B82F6]/60 disabled:cursor-not-allowed disabled:opacity-45" disabled={availableCoins < gift.coins} key={gift.coins} onClick={() => onSend(gift.coins)} type="button"><span className="text-2xl">{gift.icon}</span><span className="mt-3 block text-sm font-semibold">{gift.names[locale]}</span><span className="mt-1 block text-xs text-[#3B82F6]">{gift.coins} Coins</span></button>)}
        </div>
        <button className="mt-4 min-h-11 w-full rounded-xl border border-[var(--app-border)] px-4 text-sm font-semibold transition hover:border-[#3B82F6] hover:text-[#3B82F6]" onClick={onRecharge} type="button">{text.recharge}</button>
      </section>
    </div>
  )
}

export default SendGiftModal
