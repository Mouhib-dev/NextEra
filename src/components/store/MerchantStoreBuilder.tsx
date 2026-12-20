import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Eye,
  ImagePlus,
  Pencil,
  Plus,
  Store,
  Trash2,
  Video,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { supabase } from '../../lib/supabase'
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock'
import {
  TUNISIAN_WILAYAS,
  sanitizeStoreText,
  type CodOrder,
  type StoreConfig,
  type StoreProduct,
  type Wilaya,
} from '../../types/store'
import ProductStorefrontView from './ProductStorefrontView'

type Locale = 'EN' | 'FR' | 'AR'

const builderCopy = {
  EN: {
    incomingOrders: 'Incoming Orders',
    noOrders: 'No incoming orders yet.',
    customer: 'Customer',
    accept: 'Accept',
    reject: 'Reject',
    pending: 'Pending',
    confirmed: 'Accepted',
    cancelled: 'Rejected',
    shipped: 'Shipped',
    delivered: 'Delivered',
    title: 'Your storefront',
    subtitle: 'Set up your shop and manage the product customers will see.',
    store: 'Store settings',
    saveStore: 'Save store settings',
    storeName: 'Store name',
    storeNameError: 'Enter a store name before saving.',
    storeNamePlaceholder: 'e.g., Carthage Fashion Store',
    announcement: 'Announcement bar',
    announcementHint: 'Share an offer, welcome message, or delivery update.',
    announcementPlaceholder: 'e.g., Free delivery on orders over 100 DT',
    showAnnouncement: 'Show announcement',
    deliveryFee: 'Delivery fee (TND)',
    deliveryFeePlaceholder: 'e.g., 7',
    deliveryFeeError: 'Enter a valid delivery fee.',
    coverage: 'Delivery coverage',
    allWilayas: 'All 24 Tunisian Wilayas',
    customWilayas: 'Choose specific Wilayas',
    selectWilayas: 'Select Wilayas',
    product: 'Product details',
    myProducts: 'My Products',
    productPreview: 'Preview',
    editProduct: 'Edit',
    deleteProduct: 'Delete',
    noProducts: 'Empty list — No products have been added yet.',
    media: 'Photos and videos',
    mediaHint: 'Add multiple images or videos. Reorder them with the arrows.',
    addMedia: 'Add media',
    titleLabel: 'Product title',
    price: 'Product Price (TND)',
    discountedPrice: 'Discounted Price (TND)',
    applyDiscount: 'Apply Discount?',
    stock: 'Stock quantity',
    stockError: 'Enter a whole stock quantity of 0 or more.',
    hasSizes: 'Has Sizes?',
    hasColors: 'Has Colors?',
    sizes: 'Sizes',
    addSize: 'Add a size',
    colors: 'Colors',
    colorName: 'Color name',
    addColor: 'Add color',
    description: 'Detailed description',
    descriptionHint: 'Optional — materials, fit, care, or other helpful details.',
    save: 'Save product',
    preview: 'Preview storefront',
    saved: 'Product saved for your storefront.',
    priceError: 'Product price must be greater than 0.',
    originalPriceError: 'Discounted price must be greater than 0 and less than the product price.',
    titleError: 'Add a product title and at least one photo or video.',
    remove: 'Remove media',
    close: 'Close preview',
    required: 'Required',
  },
  FR: {
    incomingOrders: 'Commandes reçues',
    noOrders: 'Aucune commande reçue pour le moment.',
    customer: 'Client',
    accept: 'Accepter',
    reject: 'Refuser',
    pending: 'En attente',
    confirmed: 'Acceptée',
    cancelled: 'Refusée',
    shipped: 'Expédiée',
    delivered: 'Livrée',
    title: 'Votre boutique',
    subtitle: 'Configurez votre boutique et gérez les produits visibles par vos clients.',
    store: 'Paramètres de la boutique',
    saveStore: 'Enregistrer la boutique',
    storeName: 'Nom de la boutique',
    storeNameError: 'Saisissez un nom de boutique avant l’enregistrement.',
    storeNamePlaceholder: 'ex. Boutique Carthage Fashion',
    announcement: 'Bannière d’annonce',
    announcementHint: 'Partagez une offre, un message de bienvenue ou une info livraison.',
    announcementPlaceholder: 'ex. Livraison gratuite dès 100 DT',
    showAnnouncement: 'Afficher la bannière',
    deliveryFee: 'Frais de livraison (TND)',
    deliveryFeePlaceholder: 'ex. 7',
    deliveryFeeError: 'Saisissez des frais de livraison valides.',
    coverage: 'Zone de livraison',
    allWilayas: 'Les 24 gouvernorats',
    customWilayas: 'Choisir des gouvernorats',
    selectWilayas: 'Choisir les gouvernorats',
    product: 'Détails du produit',
    myProducts: 'Mes Produits',
    productPreview: 'Aperçu',
    editProduct: 'Modifier',
    deleteProduct: 'Supprimer',
    noProducts: 'Liste vide — Aucun produit ajouté pour le moment.',
    media: 'Photos et vidéos',
    mediaHint: 'Ajoutez des images ou vidéos et réorganisez-les avec les flèches.',
    addMedia: 'Ajouter des médias',
    titleLabel: 'Nom du produit',
    price: 'Prix du produit (TND)',
    discountedPrice: 'Prix remisé (TND)',
    applyDiscount: 'Appliquer une remise ?',
    stock: 'Quantité en stock',
    stockError: 'Saisissez un stock entier supérieur ou égal à 0.',
    hasSizes: 'Tailles disponibles ?',
    hasColors: 'Couleurs disponibles ?',
    sizes: 'Tailles',
    addSize: 'Ajouter une taille',
    colors: 'Couleurs',
    colorName: 'Nom de couleur',
    addColor: 'Ajouter une couleur',
    description: 'Description détaillée',
    descriptionHint: 'Facultatif — matières, coupe, entretien ou autres détails.',
    save: 'Enregistrer le produit',
    preview: 'Aperçu de la boutique',
    saved: 'Produit enregistré dans votre boutique.',
    priceError: 'Le prix du produit doit être supérieur à 0.',
    originalPriceError: 'Le prix remisé doit être supérieur à 0 et inférieur au prix du produit.',
    titleError: 'Ajoutez un titre et au moins une photo ou vidéo.',
    remove: 'Supprimer le média',
    close: 'Fermer l’aperçu',
    required: 'Obligatoire',
  },
  AR: {
    incomingOrders: 'الطلبات الواردة',
    noOrders: 'لا توجد طلبات واردة بعد.',
    customer: 'العميل',
    accept: 'قبول',
    reject: 'رفض',
    pending: 'قيد الانتظار',
    confirmed: 'مقبول',
    cancelled: 'مرفوض',
    shipped: 'تم الشحن',
    delivered: 'تم التسليم',
    title: 'متجرك',
    subtitle: 'أعدّ متجرك وأدر المنتجات التي سيشاهدها العملاء.',
    store: 'إعدادات المتجر',
    saveStore: 'حفظ إعدادات المتجر',
    storeName: 'اسم المتجر',
    storeNameError: 'أدخل اسم المتجر قبل الحفظ.',
    storeNamePlaceholder: 'مثال: متجر قرطاج للأزياء',
    announcement: 'شريط الإعلان',
    announcementHint: 'شارك عرضاً أو رسالة ترحيب أو معلومات التوصيل.',
    announcementPlaceholder: 'مثال: توصيل مجاني للطلبات فوق 100 د.ت',
    showAnnouncement: 'إظهار الإعلان',
    deliveryFee: 'معلوم التوصيل (د.ت)',
    deliveryFeePlaceholder: 'مثال: 7',
    deliveryFeeError: 'أدخل معلوم توصيل صالحًا.',
    coverage: 'نطاق التوصيل',
    allWilayas: 'كل الولايات الـ 24',
    customWilayas: 'اختيار ولايات محددة',
    selectWilayas: 'اختر الولايات',
    product: 'تفاصيل المنتج',
    myProducts: 'منتجاتي',
    productPreview: 'معاينة',
    editProduct: 'تعديل',
    deleteProduct: 'حذف',
    noProducts: 'القائمة فارغة — لم تتم إضافة أي منتج بعد.',
    media: 'الصور والفيديوهات',
    mediaHint: 'أضف صوراً أو فيديوهات ورتبها باستخدام الأسهم.',
    addMedia: 'إضافة وسائط',
    titleLabel: 'اسم المنتج',
    price: 'سعر المنتج (د.ت)',
    discountedPrice: 'السعر بعد التخفيض (د.ت)',
    applyDiscount: 'تطبيق التخفيض؟',
    stock: 'الكمية المتوفرة',
    stockError: 'أدخل كمية مخزون صحيحة لا تقل عن 0.',
    hasSizes: 'هل توجد مقاسات؟',
    hasColors: 'هل توجد ألوان؟',
    sizes: 'المقاسات',
    addSize: 'إضافة مقاس',
    colors: 'الألوان',
    colorName: 'اسم اللون',
    addColor: 'إضافة لون',
    description: 'وصف مفصل',
    descriptionHint: 'اختياري — المواد أو القياس أو العناية أو تفاصيل مفيدة أخرى.',
    save: 'حفظ المنتج',
    preview: 'معاينة المتجر',
    saved: 'تم حفظ المنتج في متجرك.',
    priceError: 'يجب أن يكون سعر المنتج أكبر من 0.',
    originalPriceError: 'يجب أن يكون السعر بعد التخفيض أكبر من 0 وأقل من سعر المنتج.',
    titleError: 'أضف اسم المنتج وصورة أو فيديو واحداً على الأقل.',
    remove: 'حذف الوسائط',
    close: 'إغلاق المعاينة',
    required: 'مطلوب',
  },
} satisfies Record<Locale, Record<string, string>>

type BuilderProps = {
  locale?: Locale
  merchantId: string
  currentStore: StoreConfig
  codOrders: CodOrder[]
  products: StoreProduct[]
  onOrder: (order: CodOrder) => void
  onOrderStatusChange: (orderId: string, status: 'confirmed' | 'cancelled') => Promise<void>
  onProductsChange: (products: StoreProduct[], config: StoreConfig) => Promise<void>
  onContact: (storeConfig: StoreConfig, product: StoreProduct, context: string) => void
}

type ProductDraft = Omit<StoreProduct, 'price' | 'originalPrice' | 'stock'> & {
  price: string
  discountedPrice: string
  stock: string
}

const colorPresets = [
  { hex: '#000000', names: { EN: 'Black', FR: 'Noir', AR: 'أسود' } },
  { hex: '#FFFFFF', names: { EN: 'White', FR: 'Blanc', AR: 'أبيض' } },
  { hex: '#EF4444', names: { EN: 'Red', FR: 'Rouge', AR: 'أحمر' } },
  { hex: '#3B82F6', names: { EN: 'Blue', FR: 'Bleu', AR: 'أزرق' } },
  { hex: '#22C55E', names: { EN: 'Green', FR: 'Vert', AR: 'أخضر' } },
  { hex: '#D6C2A1', names: { EN: 'Beige', FR: 'Beige', AR: 'بيج' } },
  { hex: '#808080', names: { EN: 'Grey', FR: 'Gris', AR: 'رمادي' } },
  { hex: '#EC4899', names: { EN: 'Pink', FR: 'Rose', AR: 'وردي' } },
  { hex: '#8B5E3C', names: { EN: 'Brown', FR: 'Marron', AR: 'بني' } },
  { hex: '#EAB308', names: { EN: 'Yellow', FR: 'Jaune', AR: 'أصفر' } },
] as const

const colorNameForHex = (hex: string, locale: Locale) => {
  const parsed = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex)
  if (!parsed) return hex.toUpperCase()
  const [red, green, blue] = parsed.slice(1).map((value) => Number.parseInt(value, 16))
  const nearest = colorPresets
    .map((preset) => {
      const channels = preset.hex.slice(1).match(/.{2}/g)?.map((value) => Number.parseInt(value, 16)) ?? []
      const distance = Math.sqrt(
        (red - channels[0]) ** 2 + (green - channels[1]) ** 2 + (blue - channels[2]) ** 2,
      )
      return { preset, distance }
    })
    .sort((left, right) => left.distance - right.distance)[0]

  return nearest && nearest.distance <= 90
    ? nearest.preset.names[locale]
    : `#${parsed.slice(1).join('').toUpperCase()}`
}

const inputClass =
  'mt-1.5 min-h-11 w-full min-w-0 rounded-xl border border-[var(--app-border)] bg-[var(--app-background)] px-3 text-sm outline-none transition focus:border-[#3B82F6]'
const labelClass = 'block min-w-0 text-sm font-medium'

const createEmptyProduct = (storeId: string): ProductDraft => ({
  id: crypto.randomUUID(),
  storeId,
  title: '',
  media: [],
  price: '',
  discountedPrice: '',
  stock: '',
  hasSizes: false,
  hasColors: false,
  sizes: [],
  colors: [],
  description: '',
  createdAt: new Date().toISOString(),
})

export default function MerchantStoreBuilder({
  locale = 'EN',
  merchantId,
  currentStore,
  codOrders,
  products,
  onOrder,
  onOrderStatusChange,
  onProductsChange,
  onContact,
}: BuilderProps) {
  const text = builderCopy[locale]
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(() => ({
    ...currentStore,
    merchantId,
    products,
  }))
  const [deliveryFeeInput, setDeliveryFeeInput] = useState(() => currentStore.deliveryPrice ? String(currentStore.deliveryPrice) : '')
  const [product, setProduct] = useState<ProductDraft>(() => createEmptyProduct(currentStore.id))
  const [editingProductId, setEditingProductId] = useState<string | null>(null)
  const [hasDiscount, setHasDiscount] = useState(false)
  const [announcementEnabled, setAnnouncementEnabled] = useState(false)
  const [sizeDraft, setSizeDraft] = useState('')
  const [colorDraft, setColorDraft] = useState(() => colorNameForHex('#3B82F6', locale))
  const [colorHexDraft, setColorHexDraft] = useState('#3B82F6')
  const [showWilayas, setShowWilayas] = useState(false)
  const [isProductsOpen, setIsProductsOpen] = useState(false)
  const [previewProduct, setPreviewProduct] = useState<StoreProduct | null>(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const uploadRef = useRef<HTMLInputElement>(null)
  const ownedObjectUrls = useRef(new Set<string>())
  const mediaFiles = useRef(new Map<string, File>())
  const sharedProductMediaUrls = useRef(new Set(products.flatMap((item) => item.media.map((media) => media.url))))

  useEffect(
    () => () => ownedObjectUrls.current.forEach((url) => {
      if (!sharedProductMediaUrls.current.has(url)) URL.revokeObjectURL(url)
    }),
    [],
  )
  useBodyScrollLock(isProductsOpen || Boolean(previewProduct))

  const updateProduct = (changes: Partial<ProductDraft>) =>
    setProduct((current) => ({ ...current, ...changes }))

  const publishProducts = async (nextProducts: StoreProduct[], nextConfig: StoreConfig) => {
    setIsSaving(true)
    try {
      const persistedProducts = await Promise.all(nextProducts.map(async (item) => ({
        ...item,
        media: await Promise.all(item.media.map(async (media) => {
          const file = mediaFiles.current.get(media.id)
          if (!file) return media
          const extension = file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '') || 'bin'
          const path = `${merchantId}/${nextConfig.id}/${item.id}/${media.id}.${extension}`
          const { error: uploadError } = await supabase.storage
            .from('store-products')
            .upload(path, file, { upsert: true, contentType: file.type })
          if (uploadError) throw uploadError
          const { data } = supabase.storage.from('store-products').getPublicUrl(path)
          mediaFiles.current.delete(media.id)
          ownedObjectUrls.current.delete(media.url)
          URL.revokeObjectURL(media.url)
          return { ...media, url: data.publicUrl }
        })),
      })))
      const persistedConfig = { ...nextConfig, products: persistedProducts }
      const retainedUrls = new Set(persistedProducts.flatMap((item) => item.media.map((media) => media.url)))
      ownedObjectUrls.current.forEach((url) => {
        if (sharedProductMediaUrls.current.has(url) && !retainedUrls.has(url)) {
          URL.revokeObjectURL(url)
          ownedObjectUrls.current.delete(url)
        }
      })
      sharedProductMediaUrls.current = retainedUrls
      await onProductsChange(persistedProducts, persistedConfig)
      setStoreConfig(persistedConfig)
      setError('')
      setNotice(text.saved)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : String(saveError))
      setNotice('')
    } finally {
      setIsSaving(false)
    }
  }

  const saveStore = () => {
    if (!sanitizeStoreText(storeConfig.storeName).trim()) {
      setError(text.storeNameError)
      setNotice('')
      return
    }
    const deliveryPrice = deliveryFeeInput.trim() === '' ? 0 : Number(deliveryFeeInput)
    if (!Number.isFinite(deliveryPrice) || deliveryPrice < 0) {
      setError(text.deliveryFeeError)
      setNotice('')
      return
    }
    const nextConfig = { ...storeConfig, deliveryPrice, products: storeConfig.products }
    setStoreConfig(nextConfig)
    void publishProducts(nextConfig.products, nextConfig)
  }

  const updateWilaya = (wilaya: Wilaya, checked: boolean) => {
    setStoreConfig((current) => {
      const selected = new Set(current.allowedWilayas)
      if (checked) selected.add(wilaya)
      else selected.delete(wilaya)
      return {
        ...current,
        allowedWilayas: TUNISIAN_WILAYAS.filter((name) => selected.has(name)),
      }
    })
  }

  const addMedia = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    const additions = files
      .filter((file) => file.type.startsWith('image/') || file.type.startsWith('video/'))
      .map((file) => {
        const url = URL.createObjectURL(file)
        ownedObjectUrls.current.add(url)
        const id = crypto.randomUUID()
        mediaFiles.current.set(id, file)
        return {
          id,
          type: file.type.startsWith('video/') ? 'video' as const : 'image' as const,
          url,
        }
      })
    if (additions.length) updateProduct({ media: [...product.media, ...additions] })
    event.target.value = ''
  }

  const removeMedia = (id: string) => {
    const media = product.media.find((item) => item.id === id)
    mediaFiles.current.delete(id)
    if (media && !sharedProductMediaUrls.current.has(media.url) && ownedObjectUrls.current.delete(media.url)) {
      URL.revokeObjectURL(media.url)
    }
    updateProduct({ media: product.media.filter((item) => item.id !== id) })
  }

  const moveMedia = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= product.media.length) return
    const media = [...product.media]
    ;[media[index], media[target]] = [media[target], media[index]]
    updateProduct({ media })
  }

  const addSize = () => {
    const size = sanitizeStoreText(sizeDraft).trim()
    if (!size || product.sizes?.includes(size)) return
    updateProduct({ sizes: [...(product.sizes ?? []), size] })
    setSizeDraft('')
  }

  const addColor = () => {
    const name = sanitizeStoreText(colorDraft).trim()
    if (!name || product.colors?.some((color) => color.name === name)) return
    updateProduct({
      colors: [...(product.colors ?? []), { name, hex: colorHexDraft }],
    })
    setColorDraft(colorNameForHex(colorHexDraft, locale))
  }

  const validateProduct = () => {
    const regularPrice = Number(product.price)
    const discountedPrice = Number(product.discountedPrice)
    const stock = Number(product.stock)
    const deliveryFee = deliveryFeeInput.trim() === '' ? 0 : Number(deliveryFeeInput)
    if (!sanitizeStoreText(storeConfig.storeName).trim()) {
      setError(text.storeNameError)
      setNotice('')
      return false
    }
    if (!sanitizeStoreText(product.title).trim() || product.media.length === 0) {
      setError(text.titleError)
      setNotice('')
      return false
    }
    if (!product.price.trim() || !Number.isFinite(regularPrice) || regularPrice <= 0) {
      setError(text.priceError)
      setNotice('')
      return false
    }
    if (
      hasDiscount &&
      (!product.discountedPrice.trim() ||
        !Number.isFinite(discountedPrice) ||
        discountedPrice <= 0 ||
        discountedPrice >= regularPrice)
    ) {
      setError(text.originalPriceError)
      setNotice('')
      return false
    }
    if (!product.stock.trim() || !Number.isInteger(stock) || stock < 0) {
      setError(text.stockError)
      setNotice('')
      return false
    }
    if (!Number.isFinite(deliveryFee) || deliveryFee < 0) {
      setError(text.deliveryFeeError)
      setNotice('')
      return false
    }
    return true
  }

  const saveProduct = () => {
    if (!validateProduct()) return
    const {
      price: regularPriceInput,
      discountedPrice: discountedPriceInput,
      stock,
      ...productDetails
    } = product
    const regularPrice = Number(regularPriceInput)
    const discountedPrice = Number(discountedPriceInput)
    const deliveryPrice = deliveryFeeInput.trim() === '' ? 0 : Number(deliveryFeeInput)
    const savedProduct: StoreProduct = {
      ...productDetails,
      id: editingProductId ?? product.id,
      storeId: storeConfig.id,
      title: sanitizeStoreText(product.title).trim(),
      description: sanitizeStoreText(product.description),
      price: hasDiscount ? discountedPrice : regularPrice,
      originalPrice: hasDiscount ? regularPrice : undefined,
      stock: Number(stock),
      createdAt: editingProductId ? product.createdAt : new Date().toISOString(),
    }
    const nextProducts = editingProductId
      ? storeConfig.products.map((item) => item.id === editingProductId ? savedProduct : item)
      : [...storeConfig.products, savedProduct]
    const nextConfig = {
      ...storeConfig,
      deliveryPrice,
      products: nextProducts,
    }
    setStoreConfig(nextConfig)
    void publishProducts(nextProducts, nextConfig)
    setProduct(createEmptyProduct(storeConfig.id))
    setEditingProductId(null)
    setHasDiscount(false)
    setSizeDraft('')
    setColorDraft('')
    setError('')
    setColorHexDraft('#3B82F6')
    setColorDraft(colorNameForHex('#3B82F6', locale))
  }

  const fieldLabel = (label: string, field: string) => (
    <label className={labelClass} htmlFor={field}>{label}</label>
  )
  const openPreview = (target?: StoreProduct) => {
    if (!target && !validateProduct()) return
    const deliveryFee = deliveryFeeInput.trim() === '' ? 0 : Number(deliveryFeeInput)
    if (!Number.isFinite(deliveryFee) || deliveryFee < 0) {
      setError(text.deliveryFeeError)
      setNotice('')
      return
    }
    setIsProductsOpen(false)
    if (target) {
      setPreviewProduct(target)
    } else {
      const {
        price: regularPriceInput,
        discountedPrice: discountedPriceInput,
        stock,
        ...productDetails
      } = product
      const regularPrice = Number(regularPriceInput)
      const discountedPrice = Number(discountedPriceInput)
      setPreviewProduct({
        ...productDetails,
        price: hasDiscount ? discountedPrice : regularPrice,
        originalPrice: hasDiscount ? regularPrice : undefined,
        stock: Number(stock),
      })
    }
  }
  const editProduct = (savedProduct: StoreProduct) => {
    setIsProductsOpen(false)
    const { price, originalPrice, stock, ...productDetails } = savedProduct
    setProduct({
      ...productDetails,
      price: String(originalPrice ?? price),
      discountedPrice: String(price),
      stock: String(stock),
    })
    setEditingProductId(savedProduct.id)
    setHasDiscount(Boolean(savedProduct.originalPrice))
    setSizeDraft('')
    setColorHexDraft('#3B82F6')
    setColorDraft(colorNameForHex('#3B82F6', locale))
    setError('')
    setNotice('')
  }
  const deleteProduct = (productId: string) => {
    const deletedProduct = storeConfig.products.find((item) => item.id === productId)
    deletedProduct?.media.forEach((media) => {
      if (ownedObjectUrls.current.delete(media.url)) URL.revokeObjectURL(media.url)
    })
    const nextProducts = storeConfig.products.filter((item) => item.id !== productId)
    const nextConfig = {
      ...storeConfig,
      products: nextProducts,
    }
    setStoreConfig(nextConfig)
    void publishProducts(nextProducts, nextConfig)
    if (editingProductId === productId) {
      setProduct(createEmptyProduct(storeConfig.id))
      setEditingProductId(null)
      setHasDiscount(false)
      setColorHexDraft('#3B82F6')
      setColorDraft(colorNameForHex('#3B82F6', locale))
    }
    if (previewProduct?.id === productId) setPreviewProduct(null)
  }

  return (
    <section className="mt-7 min-w-0 w-full max-w-full overflow-x-clip rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3 sm:p-6" dir="ltr">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#3B82F6]">
            <Store size={15} />
            {text.title}
          </p>
          <p className="mt-1 text-sm text-[var(--app-muted)]" dir="auto">{text.subtitle}</p>
        </div>
        <button
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-[#3B82F6] px-3 text-xs font-semibold text-white transition hover:bg-blue-500 sm:px-4 sm:text-sm"
          onClick={() => openPreview()}
          type="button"
        >
          {text.preview}
        </button>
      </div>

      <section className="mb-5 min-w-0 rounded-xl border border-[var(--app-border)] p-3 sm:p-5">
        <h3 className="text-sm font-bold">
          {text.incomingOrders} ({codOrders.length})
        </h3>
        {codOrders.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--app-muted)]">{text.noOrders}</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {codOrders.map((order) => (
              <li
                className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--app-background)] p-3"
                key={order.id}
              >
                <div className="min-w-0 text-sm">
                  <p className="truncate font-semibold">
                    {order.customerName} · {order.quantity} × {order.productTitle ?? order.productId}
                  </p>
                  <p className="mt-1 break-words text-xs text-[var(--app-muted)]">
                    {text.customer}: {order.customerPhone} · {order.wilaya} · {order.totalPrice.toFixed(3)} TND
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#3B82F6]">
                    {text[order.status]}
                  </p>
                </div>
                {order.status === 'pending' && (
                  <div className="flex shrink-0 gap-2">
                    <button
                      className="min-h-9 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white"
                      onClick={() => {
                        void onOrderStatusChange(order.id, 'confirmed').catch((statusError) => {
                          setError(statusError instanceof Error ? statusError.message : String(statusError))
                        })
                      }}
                      type="button"
                    >
                      {text.accept}
                    </button>
                    <button
                      className="min-h-9 rounded-lg border border-rose-500/40 px-3 text-xs font-semibold text-rose-400"
                      onClick={() => {
                        void onOrderStatusChange(order.id, 'cancelled').catch((statusError) => {
                          setError(statusError instanceof Error ? statusError.message : String(statusError))
                        })
                      }}
                      type="button"
                    >
                      {text.reject}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="space-y-5">
        <section className="rounded-xl border border-[var(--app-border)] p-3 sm:p-5">
          <h3 className="text-sm font-bold">{text.store}</h3>
          <div className="mt-4 grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
            <div className="min-w-0">
              {fieldLabel(text.storeName, 'store-name')}
              <input
                className={inputClass}
                dir="auto"
                id="store-name"
                onChange={(event) =>
                  setStoreConfig((current) => ({
                    ...current,
                    storeName: sanitizeStoreText(event.target.value),
                  }))
                }
                placeholder={text.storeNamePlaceholder}
                value={storeConfig.storeName}
              />
            </div>
            <div className="min-w-0">
              {fieldLabel(text.deliveryFee, 'delivery-price')}
              <input
                className={inputClass}
                dir="ltr"
                id="delivery-price"
                min="0"
                onChange={(event) => {
                  setDeliveryFeeInput(event.target.value)
                  setError('')
                }}
                placeholder="0"
                step="0.001"
                type="number"
                value={deliveryFeeInput}
              />
              <p className="mt-1 text-xs text-[var(--app-muted)]">{text.deliveryFeePlaceholder}</p>
            </div>
            <div className="min-w-0 md:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {fieldLabel(text.announcement, 'store-announcement')}
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--app-muted)]">
                  <input
                    checked={announcementEnabled}
                    className="accent-[#3B82F6]"
                    onChange={(event) => setAnnouncementEnabled(event.target.checked)}
                    type="checkbox"
                  />
                  {text.showAnnouncement}
                </label>
              </div>
              <input
                className={inputClass}
                dir="auto"
                id="store-announcement"
                onChange={(event) =>
                  setStoreConfig((current) => ({
                    ...current,
                    announcementText: sanitizeStoreText(event.target.value),
                  }))
                }
                placeholder={text.announcementPlaceholder}
                value={storeConfig.announcementText ?? ''}
              />
              <p className="mt-1 text-xs text-[var(--app-muted)]" dir="auto">{text.announcementHint}</p>
            </div>
            <fieldset className="min-w-0 sm:col-span-2">
              <legend className="text-sm font-medium">{text.coverage}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {([
                  ['ALL_24', text.allWilayas],
                  ['CUSTOM', text.customWilayas],
                ] as const).map(([scope, label]) => (
                  <button
                    aria-pressed={storeConfig.deliveryScope === scope}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${storeConfig.deliveryScope === scope ? 'border-[#3B82F6] bg-[#3B82F6]/10 text-[#3B82F6]' : 'border-[var(--app-border)] text-[var(--app-muted)]'}`}
                    key={scope}
                    onClick={() => {
                      setStoreConfig((current) => ({
                        ...current,
                        deliveryScope: scope,
                        allowedWilayas: scope === 'ALL_24'
                          ? [...TUNISIAN_WILAYAS]
                          : current.allowedWilayas,
                      }))
                      setShowWilayas(scope === 'CUSTOM')
                    }}
                    type="button"
                  >
                    {label}
                  </button>
                ))}
              </div>
              {storeConfig.deliveryScope === 'CUSTOM' && (
                <div className="mt-3 rounded-xl border border-[var(--app-border)] p-3">
                  <button
                    aria-expanded={showWilayas}
                    className="text-left text-sm font-semibold text-[#3B82F6]"
                    onClick={() => setShowWilayas((open) => !open)}
                    type="button"
                  >
                    {text.selectWilayas} ({storeConfig.allowedWilayas.length}/24)
                  </button>
                  {showWilayas && (
                    <div className="mt-3 grid max-h-52 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
                      {TUNISIAN_WILAYAS.map((wilaya) => (
                        <label className="flex min-w-0 items-center gap-2 text-xs" key={wilaya}>
                          <input
                            checked={storeConfig.allowedWilayas.includes(wilaya)}
                            className="accent-[#3B82F6]"
                            onChange={(event) => updateWilaya(wilaya, event.target.checked)}
                            type="checkbox"
                          />
                          <span className="truncate">{wilaya}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  {storeConfig.allowedWilayas.length === 0 && (
                    <p className="mt-2 text-xs text-rose-400">{text.required}</p>
                  )}
                </div>
              )}
            </fieldset>
          </div>
        </section>
        <div className="flex justify-end">
          <button
            className="min-h-10 rounded-lg border border-[var(--app-border)] px-4 text-xs font-semibold transition hover:border-[#3B82F6] hover:text-[#3B82F6]"
            disabled={isSaving}
            onClick={saveStore}
            type="button"
          >
            {isSaving ? '…' : text.saveStore}
          </button>
        </div>

        <button
          aria-expanded={isProductsOpen}
          className="flex min-h-12 w-full min-w-0 items-center justify-between gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-background)] px-4 text-left text-sm font-semibold transition hover:border-[#3B82F6]/60"
          onClick={() => setIsProductsOpen(true)}
          type="button"
        >
          <span className="min-w-0 truncate">{text.myProducts} ({storeConfig.products.length})</span>
          <ChevronDown className="shrink-0 text-[#3B82F6]" size={17} />
        </button>

        <section className="rounded-xl border border-[var(--app-border)] p-3 sm:p-5">
          <h3 className="text-sm font-bold">{text.product}</h3>
          <div className="mt-4 space-y-4">
            <div>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium">{text.media}</p>
                  <p className="mt-1 text-xs text-[var(--app-muted)]" dir="auto">{text.mediaHint}</p>
                </div>
                <button
                  className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[var(--app-border)] px-3 text-xs font-semibold transition hover:border-[#3B82F6] hover:text-[#3B82F6]"
                  onClick={() => uploadRef.current?.click()}
                  type="button"
                >
                  <ImagePlus size={15} />
                  {text.addMedia}
                </button>
                <input
                  accept="image/*,video/*"
                  className="sr-only"
                  multiple
                  onChange={addMedia}
                  ref={uploadRef}
                  type="file"
                />
              </div>
              {product.media.length > 0 && (
                <div className="mt-3 flex min-w-0 w-full max-w-full gap-2 overflow-x-auto pb-2">
                  {product.media.map((media, index) => (
                    <div className="relative aspect-square w-32 shrink-0 overflow-hidden rounded-xl bg-[var(--app-background)] sm:w-36" key={media.id}>
                      {media.type === 'image' ? (
                        <img alt="" className="size-full object-cover" src={media.url} />
                      ) : (
                        <video className="size-full object-cover" muted playsInline src={media.url} />
                      )}
                      {media.type === 'video' && (
                        <span className="absolute left-2 top-2 rounded-md bg-black/55 p-1 text-white"><Video size={14} /></span>
                      )}
                      <div className="absolute right-1 top-1 flex gap-1">
                        <button
                          aria-label={`Move media ${index + 1} up`}
                          className="grid size-7 place-items-center rounded-lg bg-black/60 text-white disabled:opacity-40"
                          disabled={index === 0}
                          onClick={() => moveMedia(index, -1)}
                          type="button"
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          aria-label={`Move media ${index + 1} down`}
                          className="grid size-7 place-items-center rounded-lg bg-black/60 text-white disabled:opacity-40"
                          disabled={index === product.media.length - 1}
                          onClick={() => moveMedia(index, 1)}
                          type="button"
                        >
                          <ArrowDown size={14} />
                        </button>
                        <button
                          aria-label={text.remove}
                          className="grid size-7 place-items-center rounded-lg bg-black/60 text-white hover:bg-rose-600"
                          onClick={() => removeMedia(media.id)}
                          type="button"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
              <div className="min-w-0 sm:col-span-2">
                {fieldLabel(text.titleLabel, 'product-title')}
                <input
                  className={inputClass}
                  dir="auto"
                  id="product-title"
                  onChange={(event) => updateProduct({ title: sanitizeStoreText(event.target.value) })}
                  placeholder={text.titleLabel}
                  value={product.title}
                />
              </div>
              <div className="min-w-0">
                {fieldLabel(text.price, 'product-price')}
                <input
                  className={inputClass}
                  dir="ltr"
                  id="product-price"
                  min="0.001"
                  onChange={(event) => {
                    updateProduct({ price: event.target.value })
                    setError('')
                  }}
                  placeholder="0"
                  required
                  step="0.001"
                  type="number"
                  value={product.price}
                />
              </div>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
                <input
                  checked={hasDiscount}
                  className="size-4 accent-[#3B82F6]"
                  onChange={(event) => {
                    const enabled = event.target.checked
                    if (!enabled) updateProduct({ discountedPrice: '' })
                    setHasDiscount(enabled)
                    setError('')
                  }}
                  type="checkbox"
                />
                <span>{text.applyDiscount}</span>
              </label>
              {hasDiscount && (
                <div className="min-w-0">
                  {fieldLabel(text.discountedPrice, 'product-discounted-price')}
                  <input
                    className={inputClass}
                    dir="ltr"
                    id="product-discounted-price"
                    max={product.price}
                    min="0.001"
                    onChange={(event) => {
                      updateProduct({ discountedPrice: event.target.value })
                      setError('')
                    }}
                    placeholder="0"
                    required
                    step="0.001"
                    type="number"
                    value={product.discountedPrice}
                  />
                </div>
              )}
              <div className="min-w-0">
                {fieldLabel(text.stock, 'product-stock')}
                <input
                  className={inputClass}
                  dir="ltr"
                  id="product-stock"
                  min="0"
                  onChange={(event) => updateProduct({ stock: event.target.value })}
                  placeholder="0"
                  step="1"
                  type="number"
                  value={product.stock}
                />
              </div>
            </div>

            <div className="min-w-0 rounded-xl border border-[var(--app-border)] p-3">
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
                <input
                  checked={product.hasSizes}
                  className="size-4 accent-[#3B82F6]"
                  onChange={(event) => updateProduct({ hasSizes: event.target.checked })}
                  type="checkbox"
                />
                <span dir="auto">{text.hasSizes}</span>
              </label>
              {product.hasSizes && (
                <div className="mt-2 min-w-0">
                    <p className="text-sm font-medium">{text.sizes}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {product.sizes?.map((size) => (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--app-border)] px-2.5 py-1 text-xs" key={size}>
                          {sanitizeStoreText(size)}
                          <button
                            aria-label={`Remove size ${size}`}
                            className="text-[var(--app-muted)] hover:text-rose-400"
                            onClick={() => updateProduct({ sizes: product.sizes?.filter((item) => item !== size) })}
                            type="button"
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="mt-2 flex min-w-0 gap-2">
                      <input
                        aria-label={text.addSize}
                        className="min-h-11 min-w-0 flex-1 rounded-lg border border-[var(--app-border)] bg-[var(--app-background)] px-2 text-sm outline-none focus:border-[#3B82F6]"
                        dir="auto"
                        onChange={(event) => setSizeDraft(sanitizeStoreText(event.target.value))}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault()
                            addSize()
                          }
                        }}
                        value={sizeDraft}
                      />
                      <button
                        aria-label={text.addSize}
                        className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#3B82F6] text-white"
                        onClick={addSize}
                        type="button"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                </div>
              )}
              <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
                <input
                  checked={product.hasColors}
                  className="size-4 accent-[#3B82F6]"
                  onChange={(event) => updateProduct({ hasColors: event.target.checked })}
                  type="checkbox"
                />
                <span dir="auto">{text.hasColors}</span>
              </label>
              {product.hasColors && (
                <div className="mt-2 min-w-0">
                    <p className="text-sm font-medium">{text.colors}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {product.colors?.map((color) => (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--app-border)] px-2.5 py-1 text-xs" key={color.name}>
                          <span className="size-3 rounded-full" style={{ backgroundColor: color.hex }} />
                          {sanitizeStoreText(color.name)}
                          <button
                            aria-label={`Remove color ${color.name}`}
                            className="text-[var(--app-muted)] hover:text-rose-400"
                            onClick={() => updateProduct({ colors: product.colors?.filter((item) => item.name !== color.name) })}
                            type="button"
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="mt-3 flex max-w-full flex-wrap gap-2">
                      {colorPresets.map((preset) => (
                        <button
                          aria-label={preset.names[locale]}
                          aria-pressed={colorHexDraft.toLowerCase() === preset.hex.toLowerCase()}
                          className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[var(--app-border)] px-2 text-xs hover:border-[#3B82F6]"
                          key={preset.hex}
                          onClick={() => {
                            setColorHexDraft(preset.hex)
                            setColorDraft(preset.names[locale])
                          }}
                          type="button"
                        >
                          <span
                            className="size-3 rounded-full border border-[var(--app-border)]"
                            style={{ backgroundColor: preset.hex }}
                          />
                          {preset.names[locale]}
                        </button>
                      ))}
                    </div>
                    <div className="mt-2 flex min-w-0 gap-2">
                      <input
                        aria-label={text.colorName}
                        className="min-h-11 min-w-0 flex-1 rounded-lg border border-[var(--app-border)] bg-[var(--app-background)] px-2 text-sm outline-none focus:border-[#3B82F6]"
                        dir="auto"
                        onChange={(event) => setColorDraft(sanitizeStoreText(event.target.value))}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault()
                            addColor()
                          }
                        }}
                        placeholder={text.colorName}
                        value={colorDraft}
                      />
                      <input
                        aria-label={`${text.colorName} hex`}
                        className="size-10 shrink-0 cursor-pointer rounded-lg border border-[var(--app-border)] bg-transparent p-1"
                        onChange={(event) => {
                          const hex = event.target.value
                          setColorHexDraft(hex)
                          setColorDraft(colorNameForHex(hex, locale))
                        }}
                        type="color"
                        value={colorHexDraft}
                      />
                      <button
                        aria-label={text.addColor}
                        className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#3B82F6] text-white"
                        onClick={addColor}
                        type="button"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                </div>
              )}
            </div>

            <div>
              {fieldLabel(text.description, 'product-description')}
              <textarea
                className="mt-1.5 min-h-28 w-full resize-y rounded-xl border border-[var(--app-border)] bg-[var(--app-background)] p-3 text-sm outline-none transition focus:border-[#3B82F6]"
                dir="auto"
                id="product-description"
                onChange={(event) => updateProduct({ description: sanitizeStoreText(event.target.value) })}
                placeholder={text.descriptionHint}
                value={product.description}
              />
            </div>
          </div>
        </section>

        {(error || notice) && (
          <p className={`rounded-xl px-3 py-2 text-sm ${error ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-500'}`} role={error ? 'alert' : 'status'}>
            {error || notice}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <button
            className="min-h-11 rounded-xl border border-[var(--app-border)] px-4 text-sm font-semibold transition hover:border-[#3B82F6] hover:text-[#3B82F6]"
            onClick={() => openPreview()}
            type="button"
          >
            {text.preview}
          </button>
          <button
            className="min-h-11 rounded-xl bg-[#3B82F6] px-5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
            disabled={isSaving}
            onClick={saveProduct}
            type="button"
          >
            {isSaving ? '…' : text.save}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isProductsOpen && (
          <motion.div
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[80] grid w-full max-w-full place-items-center overflow-x-clip bg-black/65 p-3 backdrop-blur-sm sm:p-6"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            onClick={() => setIsProductsOpen(false)}
          >
            <section
              aria-labelledby="merchant-products-title"
              aria-modal="true"
              className="max-h-[90dvh] w-full max-w-3xl overflow-x-clip overflow-y-auto rounded-2xl border border-[var(--app-border)] bg-[var(--app-background)] p-3 shadow-2xl sm:p-6"
              onClick={(event) => event.stopPropagation()}
              role="dialog"
            >
              <header className="flex items-start justify-between gap-3">
                <h2 className="min-w-0 text-lg font-bold" id="merchant-products-title">
                  {text.myProducts} ({storeConfig.products.length})
                </h2>
                <button
                  aria-label={text.close}
                  className="grid size-9 shrink-0 place-items-center rounded-full text-[var(--app-muted)] hover:bg-[var(--app-surface)]"
                  onClick={() => setIsProductsOpen(false)}
                  type="button"
                >
                  <X size={18} />
                </button>
              </header>
              {storeConfig.products.length === 0 ? (
                <p className="mt-6 rounded-xl border border-dashed border-[var(--app-border)] px-4 py-8 text-center text-sm text-[var(--app-muted)]">
                  {text.noProducts}
                </p>
              ) : (
                <ul className="mt-5 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
                  {storeConfig.products.map((savedProduct) => (
                    <li
                      className="flex min-w-0 gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3"
                      key={savedProduct.id}
                    >
                      {savedProduct.media[0]?.type === 'video' ? (
                        <video
                          className="size-20 shrink-0 rounded-lg bg-[var(--app-background)] object-cover"
                          muted
                          playsInline
                          src={savedProduct.media[0].url}
                        />
                      ) : (
                        <img
                          alt=""
                          className="size-20 shrink-0 rounded-lg bg-[var(--app-background)] object-cover"
                          src={savedProduct.media[0]?.url}
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold" title={savedProduct.title}>
                          {savedProduct.title}
                        </p>
                        <p className="mt-1 text-xs font-bold text-[#3B82F6]">
                          {savedProduct.price.toFixed(3)} TND
                          {savedProduct.originalPrice !== undefined && (
                            <span className="ml-1 font-normal text-[var(--app-muted)] line-through">
                              {savedProduct.originalPrice.toFixed(3)} TND
                            </span>
                          )}
                        </p>
                        <p className="mt-1 text-xs text-[var(--app-muted)]">
                          {text.stock}: {savedProduct.stock}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <button
                            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--app-border)] px-2 text-xs font-semibold hover:border-[#3B82F6] hover:text-[#3B82F6]"
                            onClick={() => openPreview(savedProduct)}
                            type="button"
                          >
                            <Eye size={13} />
                            {text.productPreview}
                          </button>
                          <button
                            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[var(--app-border)] px-2 text-xs font-semibold hover:border-[#3B82F6] hover:text-[#3B82F6]"
                            onClick={() => editProduct(savedProduct)}
                            type="button"
                          >
                            <Pencil size={13} />
                            {text.editProduct}
                          </button>
                          <button
                            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-rose-500/30 px-2 text-xs font-semibold text-rose-400 hover:border-rose-500"
                            onClick={() => deleteProduct(savedProduct.id)}
                            type="button"
                          >
                            <Trash2 size={13} />
                            {text.deleteProduct}
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {previewProduct && (
          <motion.div
            animate={{ opacity: 1 }}
            className="fixed inset-x-0 bottom-0 top-28 z-40 w-full max-w-full overflow-x-clip overflow-y-auto bg-[var(--app-background)] md:top-16"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
          >
            <div className="sticky top-0 z-10 flex min-h-12 items-center justify-between border-b border-[var(--app-border)] bg-[var(--app-background)]/95 px-4 backdrop-blur">
              <p className="text-sm font-semibold">{text.preview}</p>
              <button
                aria-label={text.close}
                className="grid size-11 place-items-center rounded-full text-[var(--app-muted)] hover:bg-[var(--app-surface)]"
                onClick={() => setPreviewProduct(null)}
                type="button"
              >
                <X size={18} />
              </button>
            </div>
            <ProductStorefrontView
              locale={locale}
              onOrder={onOrder}
              onContact={(context) => onContact({
                ...storeConfig,
                deliveryPrice: deliveryFeeInput.trim() === '' ? 0 : Number(deliveryFeeInput),
                announcementText: announcementEnabled ? storeConfig.announcementText : '',
              }, previewProduct, context)}
              product={previewProduct}
              storeConfig={{
                ...storeConfig,
                deliveryPrice: deliveryFeeInput.trim() === '' ? 0 : Number(deliveryFeeInput),
                announcementText: announcementEnabled ? storeConfig.announcementText : '',
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
