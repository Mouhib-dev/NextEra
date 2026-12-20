import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MessageCircle,
  Minus,
  Plus,
  X,
} from 'lucide-react'
import { useMemo, useState, type FormEvent, type TouchEvent } from 'react'
import {
  sanitizeStoreText,
  type CodOrder,
  type StoreConfig,
  type StoreProduct,
  type Wilaya,
} from '../../types/store'
import { isValidTunisianPhone, TUNISIAN_WILAYAS } from '../../data/tunisiaData'
import { recordDiagnostic } from '../../utils/healthMonitor'

type Locale = 'EN' | 'FR' | 'AR'

const copy = {
  EN: {
    discountLabel: (percentage: number) => `${percentage}% OFF`,
    stock: (count: number) => `In stock (${count} left)`,
    outOfStock: 'Out of stock',
    size: 'Choose a size',
    color: 'Choose a color',
    name: 'Full name',
    phone: 'Tunisian phone number',
    phonePlaceholder: '2X XXX XXX',
    phoneError: 'Enter 8 digits starting with 2, 4, 5, or 9.',
    wilaya: 'Wilaya',
    wilayaPlaceholder: 'Choose your wilaya',
    address: 'Detailed address',
    addressPlaceholder: 'Street, building, neighbourhood',
    subtotal: 'Subtotal',
    delivery: 'Delivery fee',
    coverage: (count: number) => `Delivery available in ${count} wilayas`,
    total: 'Total price',
    buy: 'Buy now',
    confirmed: 'Order received! The store will contact you to confirm.',
    orderError: 'The order could not be placed. Please try again.',
    quantity: 'Quantity',
    contact: 'Contact us on Nextera',
    close: 'Close',
    chatContext: 'Hi! I’m interested in',
    currency: 'DT',
  },
  FR: {
    discountLabel: (percentage: number) => `${percentage} % de réduction`,
    stock: (count: number) => `En stock (${count} restants)`,
    outOfStock: 'Rupture de stock',
    size: 'Choisir une taille',
    color: 'Choisir une couleur',
    name: 'Nom complet',
    phone: 'Numéro de téléphone tunisien',
    phonePlaceholder: '2X XXX XXX',
    phoneError: 'Saisissez 8 chiffres commençant par 2, 4, 5 ou 9.',
    wilaya: 'Gouvernorat',
    wilayaPlaceholder: 'Choisir votre gouvernorat',
    address: 'Adresse détaillée',
    addressPlaceholder: 'Rue, immeuble, quartier',
    subtotal: 'Sous-total',
    delivery: 'Frais de livraison',
    coverage: (count: number) => `Livraison dans ${count} gouvernorats`,
    total: 'Prix total',
    buy: 'Commander',
    confirmed: 'Commande reçue ! Le vendeur vous contactera pour confirmer.',
    orderError: 'La commande n’a pas pu être envoyée. Veuillez réessayer.',
    quantity: 'Quantité',
    contact: 'Contactez-nous sur Nextera',
    close: 'Fermer',
    chatContext: 'Bonjour ! Ce produit m’intéresse :',
    currency: 'DT',
  },
  AR: {
    discountLabel: (percentage: number) => `${percentage}% خصم`,
    stock: (count: number) => `متوفر (${count} قطع)`,
    outOfStock: 'غير متوفر',
    size: 'اختر المقاس',
    color: 'اختر اللون',
    name: 'الاسم الكامل',
    phone: 'رقم الهاتف التونسي',
    phonePlaceholder: '2X XXX XXX',
    phoneError: 'أدخل 8 أرقام تبدأ بـ 2 أو 4 أو 5 أو 9.',
    wilaya: 'الولاية',
    wilayaPlaceholder: 'اختر ولايتك',
    address: 'العنوان بالتفصيل',
    addressPlaceholder: 'الشارع، المبنى، الحي',
    subtotal: 'المجموع الفرعي',
    delivery: 'معلوم التوصيل',
    coverage: (count: number) => `التوصيل متاح إلى ${count} ولاية`,
    total: 'السعر الإجمالي',
    buy: 'اطلب الآن',
    confirmed: 'تم استلام طلبك! سيتصل بك المتجر للتأكيد.',
    orderError: 'تعذر إرسال الطلب. يرجى المحاولة مرة أخرى.',
    quantity: 'الكمية',
    contact: 'تواصل معنا على نكستيرا',
    close: 'إغلاق',
    chatContext: 'مرحباً! أنا مهتم بـ',
    currency: 'د.ت',
  },
} satisfies Record<Locale, Record<string, string | ((value: number) => string)>>

type StorefrontProps = {
  storeConfig: StoreConfig
  product: StoreProduct
  locale?: Locale
  isGuest?: boolean
  onGuestAction?: () => void
  onOrder?: (order: CodOrder) => Promise<void> | void
  onContact: (context: string) => void
  onClose?: () => void
}

const formatPrice = (amount: number) => amount.toFixed(3)

export default function ProductStorefrontView({
  storeConfig,
  product,
  locale = 'EN',
  isGuest = false,
  onGuestAction,
  onOrder,
  onContact,
  onClose,
}: StorefrontProps) {
  const text = copy[locale]
  const [activeMedia, setActiveMedia] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [stock, setStock] = useState(product.stock)
  const [selectedSize, setSelectedSize] = useState('')
  const [selectedColor, setSelectedColor] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [wilaya, setWilaya] = useState<Wilaya | ''>('')
  const [address, setAddress] = useState('')
  const [phoneError, setPhoneError] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [orderError, setOrderError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [touchStart, setTouchStart] = useState<number | null>(null)

  const allowedWilayas = useMemo(
    () =>
      storeConfig.deliveryScope === 'ALL_24'
        ? [...TUNISIAN_WILAYAS]
        : storeConfig.allowedWilayas,
    [storeConfig.allowedWilayas, storeConfig.deliveryScope],
  )
  const currentMedia = product.media[activeMedia]
  const discount =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round((1 - product.price / product.originalPrice) * 100)
      : 0
  const subtotal = product.price * quantity
  const total = subtotal + storeConfig.deliveryPrice
  const nameRequired = customerName.trim().length > 0
  const addressRequired = address.trim().length > 0
  const phoneIsValid = isValidTunisianPhone(customerPhone)
  const requireAccount = () => {
    if (!isGuest) return true
    recordDiagnostic('failed-action', 'Blocked storefront action: sign-in is required.', 'info')
    onGuestAction?.()
    return false
  }

  const moveMedia = (direction: -1 | 1) => {
    if (product.media.length < 2) return
    setActiveMedia((current) =>
      (current + direction + product.media.length) % product.media.length,
    )
  }

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    setTouchStart(event.changedTouches[0]?.clientX ?? null)
  }

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const end = event.changedTouches[0]?.clientX
    if (touchStart === null || end === undefined) return
    const distance = end - touchStart
    if (Math.abs(distance) > 40) moveMedia(distance > 0 ? -1 : 1)
    setTouchStart(null)
  }

  const submitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!requireAccount()) return
    setPhoneError(!phoneIsValid)
    if (
      !nameRequired ||
      !addressRequired ||
      !phoneIsValid ||
      !wilaya ||
      stock < 1 ||
      (product.hasSizes && Boolean(product.sizes?.length) && !selectedSize) ||
      (product.hasColors && Boolean(product.colors?.length) && !selectedColor)
    ) {
      recordDiagnostic('failed-action', 'Storefront order validation failed.', 'warning')
      return
    }

    const order: CodOrder = {
      id: crypto.randomUUID(),
      productId: product.id,
      productTitle: sanitizeStoreText(product.title).trim(),
      merchantId: storeConfig.merchantId,
      customerName: sanitizeStoreText(customerName).trim(),
      customerPhone,
      wilaya,
      address: sanitizeStoreText(address).trim(),
      selectedSize: selectedSize || undefined,
      selectedColor: selectedColor || undefined,
      quantity,
      deliveryFee: storeConfig.deliveryPrice,
      totalPrice: total,
      status: 'pending',
    }
    setIsSubmitting(true)
    setOrderError('')
    try {
      await onOrder?.(order)
    } catch (error) {
      recordDiagnostic('failed-action', `COD order submission failed: ${error instanceof Error ? error.message : String(error)}`)
      setOrderError(error instanceof Error ? error.message : text.orderError)
      setIsSubmitting(false)
      return
    }
    setStock((current) => Math.max(0, current - quantity))
    setQuantity(1)
    setConfirmation(text.confirmed as string)
    setIsSubmitting(false)
  }

  const openChat = () => {
    if (!requireAccount()) return
    const context = `${text.chatContext} ${sanitizeStoreText(product.title)}`
    onContact(context)
  }

  const label = (key: string) =>
    text[key as keyof typeof text] as string

  return (
    <div
      className="min-h-full min-w-0 w-full max-w-full overflow-x-hidden bg-[var(--app-background)] text-[var(--app-text)]"
      dir="ltr"
    >
      {sanitizeStoreText(storeConfig.announcementText ?? '').trim() && (
        <div className="bg-[#3B82F6] px-4 py-2 text-center text-xs font-medium text-white sm:text-sm" dir="auto">
          {sanitizeStoreText(storeConfig.announcementText ?? '')}
        </div>
      )}
      <header className="flex min-h-14 items-center justify-between gap-3 border-b border-[var(--app-border)] px-4 py-2 sm:px-7">
        <p className="mx-auto min-w-0 max-w-6xl flex-1 truncate text-center text-lg font-black tracking-tight sm:text-left" dir="auto">
          {sanitizeStoreText(storeConfig.storeName)}
          <span className="text-[#3B82F6]">.</span>
        </p>
        {onClose && (
          <button
            aria-label={label('close')}
            className="grid size-11 shrink-0 place-items-center rounded-full text-[var(--app-muted)] transition hover:bg-[var(--app-surface)] hover:text-[var(--app-text)]"
            onClick={onClose}
            type="button"
          >
            <X size={19} />
          </button>
        )}
      </header>

      <main className="mx-auto grid w-full max-w-6xl min-w-0 grid-cols-1 gap-6 px-4 py-5 sm:px-7 sm:py-8 lg:grid-cols-2 lg:gap-10">
        <section className="min-w-0" aria-label="Product media gallery">
          <div
            className="relative aspect-square max-h-[360px] w-full overflow-hidden rounded-2xl bg-[var(--app-surface)] sm:max-h-none sm:rounded-3xl"
            onTouchEnd={handleTouchEnd}
            onTouchStart={handleTouchStart}
          >
            <AnimatePresence mode="wait">
              {currentMedia && (
                <motion.div
                  animate={{ opacity: 1 }}
                  className="absolute inset-0"
                  exit={{ opacity: 0 }}
                  initial={{ opacity: 0 }}
                  key={currentMedia.id}
                  transition={{ duration: 0.18 }}
                >
                  {currentMedia.type === 'video' ? (
                    <video
                      autoPlay
                      className="size-full object-cover"
                      controls
                      key={currentMedia.url}
                      muted
                      playsInline
                      src={currentMedia.url}
                    />
                  ) : (
                    <img
                      alt={sanitizeStoreText(product.title)}
                      className="size-full object-cover"
                      src={currentMedia.url}
                    />
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            {product.media.length > 1 && (
              <>
                <button
                  aria-label="Previous image"
                  className="absolute left-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/65"
                  onClick={() => moveMedia(-1)}
                  type="button"
                >
                  <ArrowLeft size={18} />
                </button>
                <button
                  aria-label="Next image"
                  className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/65"
                  onClick={() => moveMedia(1)}
                  type="button"
                >
                  <ArrowRight size={18} />
                </button>
              </>
            )}
          </div>
          {product.media.length > 1 && (
            <div className="no-scrollbar mt-3 flex max-w-full gap-2 overflow-x-auto">
              {product.media.map((media, index) => (
                <button
                  aria-label={`View media ${index + 1}`}
                  aria-pressed={activeMedia === index}
                  className={`relative size-[68px] shrink-0 overflow-hidden rounded-xl border-2 sm:size-[76px] ${activeMedia === index ? 'border-[#3B82F6]' : 'border-transparent'}`}
                  key={media.id}
                  onClick={() => setActiveMedia(index)}
                  type="button"
                >
                  {media.type === 'image' ? (
                    <img alt="" className="size-full object-cover" src={media.url} />
                  ) : (
                    <video className="size-full object-cover" muted playsInline src={media.url} />
                  )}
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="min-w-0">
          <section aria-label="Product price and availability">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-2xl font-black tracking-tight sm:text-3xl" dir="ltr">
                {formatPrice(product.price)} {label('currency')}
              </p>
              {discount > 0 && (
                <>
                  <span className="text-sm text-[var(--app-muted)] line-through" dir="ltr">
                    {formatPrice(product.originalPrice!)} {label('currency')}
                  </span>
                  <span className="rounded-full bg-[#3B82F6]/12 px-2.5 py-1 text-xs font-bold text-[#3B82F6]">
                    {(text.discountLabel as (percentage: number) => string)(discount)}
                  </span>
                </>
              )}
            </div>
            <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${stock > 0 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-400'}`}>
              {stock > 0 ? (text.stock as (count: number) => string)(stock) : label('outOfStock')}
            </span>
          </section>

          <h1 className="mt-4 break-words text-left text-xl font-bold leading-tight sm:text-2xl" dir="auto">
            {sanitizeStoreText(product.title)}
          </h1>

          {(product.hasSizes || product.hasColors) && (
            <div className="mt-5 space-y-4">
              {product.hasSizes && Boolean(product.sizes?.length) && (
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">{label('size')}</legend>
                  <div className="flex flex-wrap gap-2">
                    {product.sizes?.map((size) => (
                      <button
                        aria-pressed={selectedSize === size}
                        className={`min-h-11 min-w-11 rounded-xl border px-3 py-2 text-sm font-semibold transition ${selectedSize === size ? 'border-[#3B82F6] bg-[#3B82F6]/10 text-[#3B82F6]' : 'border-[var(--app-border)] hover:border-[#3B82F6]/60'}`}
                        key={size}
                        onClick={() => {
                          if (requireAccount()) setSelectedSize(size)
                        }}
                        type="button"
                      >
                        {sanitizeStoreText(size)}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
              {product.hasColors && Boolean(product.colors?.length) && (
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">{label('color')}</legend>
                  <div className="flex flex-wrap gap-2">
                    {product.colors?.map((color) => (
                      <button
                        aria-label={sanitizeStoreText(color.name)}
                        aria-pressed={selectedColor === color.name}
                        className={`flex min-h-11 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${selectedColor === color.name ? 'border-[#3B82F6] bg-[#3B82F6]/10' : 'border-[var(--app-border)] hover:border-[#3B82F6]/60'}`}
                        key={color.name}
                        onClick={() => {
                          if (requireAccount()) setSelectedColor(color.name)
                        }}
                        type="button"
                      >
                        <span className="size-4 rounded-full border border-black/10" style={{ backgroundColor: color.hex }} />
                        {sanitizeStoreText(color.name)}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
            </div>
          )}

          {!isGuest && (
            <form className="mt-6 space-y-3" id="storefront-order-form" onSubmit={submitOrder}>
            <label className="block text-sm font-medium">
              {label('name')}
              <input
                autoComplete="name"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm outline-none transition focus:border-[#3B82F6]"
                dir="auto"
                onChange={(event) => setCustomerName(sanitizeStoreText(event.target.value))}
                required
                value={customerName}
              />
            </label>
            <label className="block text-sm font-medium">
              {label('phone')}
              <input
                autoComplete="tel-national"
                className={`mt-1.5 min-h-11 w-full rounded-xl border bg-[var(--app-surface)] px-3 text-sm outline-none transition focus:border-[#3B82F6] ${phoneError ? 'border-rose-500' : 'border-[var(--app-border)]'}`}
                dir="ltr"
                id="storefront-phone"
                inputMode="numeric"
                maxLength={8}
                onChange={(event) => {
                  setCustomerPhone(event.target.value.replace(/\D/g, '').slice(0, 8))
                  setPhoneError(false)
                }}
                placeholder={label('phonePlaceholder')}
                required
                value={customerPhone}
              />
              {phoneError && (
                <span className="mt-1 block text-xs text-rose-400" role="alert">
                  {label('phoneError')}
                </span>
              )}
            </label>
            <label className="block text-sm font-medium">
              {label('wilaya')}
              <select
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm outline-none transition focus:border-[#3B82F6]"
                onChange={(event) => setWilaya(event.target.value as Wilaya)}
                required
                value={wilaya}
              >
                <option value="">{label('wilayaPlaceholder')}</option>
                {allowedWilayas.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              {label('address')}
              <input
                autoComplete="street-address"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm outline-none transition focus:border-[#3B82F6]"
                dir="auto"
                onChange={(event) => setAddress(sanitizeStoreText(event.target.value))}
                placeholder={label('addressPlaceholder')}
                required
                value={address}
              />
            </label>
            </form>
          )}

          <section className="mt-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4" aria-label="Price breakdown">
            <div className="space-y-2.5 text-sm">
              <div className="flex min-w-0 justify-between gap-3">
                <span className="min-w-0 break-words text-[var(--app-muted)]">{label('subtotal')} ({formatPrice(product.price)} × {quantity})</span>
                <span className="shrink-0" dir="ltr">{formatPrice(subtotal)} {label('currency')}</span>
              </div>
              <div className="flex min-w-0 justify-between gap-3">
                <span className="min-w-0 break-words text-[var(--app-muted)]">{label('delivery')}</span>
                <span className="shrink-0" dir="ltr">{formatPrice(storeConfig.deliveryPrice)} {label('currency')}</span>
              </div>
              <p className="border-t border-[var(--app-border)] pt-2 text-xs text-[var(--app-muted)]">
                {storeConfig.deliveryScope === 'ALL_24'
                  ? (text.coverage as (count: number) => string)(24)
                  : (text.coverage as (count: number) => string)(allowedWilayas.length)}
              </p>
              <div className="flex min-w-0 justify-between gap-3 border-t border-[var(--app-border)] pt-3 text-base font-bold">
                <span className="min-w-0">{label('total')}</span>
                <span className="shrink-0" dir="ltr">{formatPrice(total)} {label('currency')}</span>
              </div>
            </div>
          </section>

          <div className="mt-4 flex min-w-0 gap-2">
            <div className="flex h-12 shrink-0 items-center rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)]">
              <button
                aria-label="Decrease quantity"
                className="grid size-11 place-items-center text-[var(--app-muted)] disabled:opacity-40"
                disabled={quantity <= 1}
                onClick={() => {
                  if (requireAccount()) setQuantity((value) => Math.max(1, value - 1))
                }}
                type="button"
              >
                <Minus size={16} />
              </button>
              <span aria-label={label('quantity')} className="min-w-7 text-center text-sm font-semibold" dir="ltr">{quantity}</span>
              <button
                aria-label="Increase quantity"
                className="grid size-11 place-items-center text-[var(--app-muted)] disabled:opacity-40"
                disabled={quantity >= stock}
                onClick={() => {
                  if (requireAccount()) setQuantity((value) => Math.min(stock, value + 1))
                }}
                type="button"
              >
                <Plus size={16} />
              </button>
            </div>
            <button
              className="flex min-h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-[#3B82F6] px-3 text-sm font-bold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-500"
              disabled={stock === 0 || isSubmitting}
              onClick={(event) => {
                if (!requireAccount()) event.preventDefault()
              }}
              type={isGuest ? 'button' : 'submit'}
              form={isGuest ? undefined : 'storefront-order-form'}
            >
              {stock === 0 ? label('outOfStock') : isSubmitting ? '…' : label('buy')}
            </button>
          </div>
          {orderError && <p className="mt-3 text-sm text-rose-400" role="alert">{orderError}</p>}
          <AnimatePresence>
            {confirmation && (
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-sm text-emerald-500"
                exit={{ opacity: 0, y: -6 }}
                initial={{ opacity: 0, y: 6 }}
                role="status"
              >
                <Check className="mt-0.5 shrink-0" size={17} />
                <span>{confirmation}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {sanitizeStoreText(product.description).trim() && (
            <section className="mt-6 border-t border-[var(--app-border)] pt-5">
              <h2 className="text-sm font-bold">{locale === 'AR' ? 'تفاصيل المنتج' : locale === 'FR' ? 'Description' : 'Description'}</h2>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-[var(--app-muted)]" dir="auto">
                {sanitizeStoreText(product.description)}
              </p>
            </section>
          )}
          <button
            className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[var(--app-border)] px-4 text-sm font-semibold transition hover:border-[#3B82F6] hover:text-[#3B82F6]"
            onClick={openChat}
            type="button"
          >
            <MessageCircle size={17} />
            {label('contact')}
          </button>
        </div>
      </main>

    </div>
  )
}
