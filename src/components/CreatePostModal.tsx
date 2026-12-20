import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { ImagePlus, Plus, X } from 'lucide-react'
import { currentFeedUser, sanitizeUserInput, type PostItem } from '../data/feedMockData'
import type { Locale } from '../pages/authContent'
import { useBodyScrollLock } from '../hooks/useBodyScrollLock'

const copy = {
  EN: { title: 'Create a post', caption: 'Caption', placeholder: 'Share a moment from Tunisia…', media: 'Choose video or photos', hashtags: 'Hashtags', addTag: 'Add hashtag', suggestions: 'Trending in Tunisia', product: 'Tag Product from My Store', publish: 'Share post', cancel: 'Cancel', limit: 'Videos must be 180 seconds or shorter. Add up to 10 hashtags.', tooLong: 'This video is longer than 180 seconds.', invalid: 'Choose one video or up to 10 photos of the same type.', required: 'Add media and a caption to continue.', quantity: 'Enable quantity', sizes: 'Enable sizes', colors: 'Enable colors', sizesPlaceholder: 'S, M, L, XL', colorsPlaceholder: 'Blue, White, Black' },
  FR: { title: 'Créer une publication', caption: 'Légende', placeholder: 'Partagez un moment de Tunisie…', media: 'Choisir une vidéo ou des photos', hashtags: 'Hashtags', addTag: 'Ajouter un hashtag', suggestions: 'Tendances en Tunisie', product: 'Identifier un produit de ma boutique', publish: 'Publier', cancel: 'Annuler', limit: 'Les vidéos ne dépassent pas 180 secondes. Ajoutez jusqu’à 10 hashtags.', tooLong: 'Cette vidéo dépasse 180 secondes.', invalid: 'Choisissez une vidéo ou jusqu’à 10 photos du même type.', required: 'Ajoutez un média et une légende pour continuer.', quantity: 'Activer la quantité', sizes: 'Activer les tailles', colors: 'Activer les couleurs', sizesPlaceholder: 'S, M, L, XL', colorsPlaceholder: 'Bleu, blanc, noir' },
  AR: { title: 'إنشاء منشور', caption: 'الوصف', placeholder: 'شارك لحظة من تونس…', media: 'اختر فيديو أو صورًا', hashtags: 'وسوم', addTag: 'أضف وسمًا', suggestions: 'الأكثر رواجًا في تونس', product: 'إضافة منتج من متجري', publish: 'نشر', cancel: 'إلغاء', limit: 'يجب ألا يتجاوز الفيديو ١٨٠ ثانية. أضف حتى ١٠ وسوم.', tooLong: 'مدة الفيديو تتجاوز ١٨٠ ثانية.', invalid: 'اختر فيديو واحدًا أو حتى ١٠ صور من النوع نفسه.', required: 'أضف وسائط ووصفًا للمتابعة.', quantity: 'تفعيل الكمية', sizes: 'تفعيل المقاسات', colors: 'تفعيل الألوان', sizesPlaceholder: 'S, M, L, XL', colorsPlaceholder: 'أزرق، أبيض، أسود' },
} as const

const products = [
  { id: 'yasmine-print', title: 'Sidi Bou art print', priceTND: 32, images: ['https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1080&q=85'], description: 'Locally printed art card inspired by Sidi Bou Said.', stockStatus: 'in-stock' as const },
  { id: 'yasmine-tote', title: 'Blue Medina tote', priceTND: 45, images: ['https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1080&q=85'], description: 'Everyday cotton tote featuring a Tunisian blue-door illustration.', stockStatus: 'in-stock' as const },
]

type CreatePostModalProps = {
  locale: Locale
  isBusinessMode: boolean
  hashtagCounts: Record<string, number>
  onClose: () => void
  onCreate: (post: PostItem) => void
}

function CreatePostModal({ locale, isBusinessMode, hashtagCounts, onClose, onCreate }: CreatePostModalProps) {
  const [files, setFiles] = useState<File[]>([])
  const [previewUrls, setPreviewUrls] = useState<string[]>([])
  const [videoDuration, setVideoDuration] = useState<number>()
  const [caption, setCaption] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [productId, setProductId] = useState('')
  const [quantityEnabled, setQuantityEnabled] = useState(false)
  const [sizesEnabled, setSizesEnabled] = useState(false)
  const [colorsEnabled, setColorsEnabled] = useState(false)
  const [sizesInput, setSizesInput] = useState('S, M, L, XL')
  const [colorsInput, setColorsInput] = useState('Blue, White, Black')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const text = copy[locale]
  useBodyScrollLock(true)
  const trending = Object.entries(hashtagCounts).sort(([, countA], [, countB]) => countB - countA)

  const selectFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? [])
    const isVideo = selected[0]?.type.startsWith('video/')
    if (!selected.length || selected.some((file) => file.type.startsWith('video/') !== isVideo) || (isVideo && selected.length !== 1) || (!isVideo && selected.length > 10)) {
      setError(text.invalid)
      return
    }
    if (selected.some((file) => !file.type.startsWith('video/') && !file.type.startsWith('image/'))) {
      setError(text.invalid)
      return
    }
    let detectedDuration: number | undefined
    if (isVideo) {
      const objectUrl = URL.createObjectURL(selected[0])
      detectedDuration = await new Promise<number>((resolve) => {
        const video = document.createElement('video')
        video.preload = 'metadata'
        video.onloadedmetadata = () => resolve(video.duration)
        video.onerror = () => resolve(Number.POSITIVE_INFINITY)
        video.src = objectUrl
      })
      URL.revokeObjectURL(objectUrl)
      if (detectedDuration > 180) {
        setError(text.tooLong)
        return
      }
    }
    previewUrls.forEach((url) => URL.revokeObjectURL(url))
    setFiles(selected)
    setPreviewUrls(selected.map((file) => URL.createObjectURL(file)))
    setVideoDuration(detectedDuration)
    setError('')
  }

  const addTag = (candidate: string) => {
    const tag = sanitizeUserInput(candidate.trim().replace(/^#*/, ''), 40).replace(/\s+/g, '_')
    if (!tag || tags.length >= 10 || tags.some((item) => item.toLowerCase() === `#${tag}`.toLowerCase())) return
    setTags((current) => [...current, `#${tag}`])
    setTagInput('')
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const safeCaption = sanitizeUserInput(caption.trim())
    const options = (value: string) => value.split(',').map((item) => sanitizeUserInput(item.trim(), 40)).filter(Boolean)
    if (!files.length || !safeCaption) {
      setError(text.required)
      return
    }
    if ((sizesEnabled && !options(sizesInput).length) || (colorsEnabled && !options(colorsInput).length)) {
      setError(text.required)
      return
    }
    const mediaType = files[0].type.startsWith('video/') ? 'video' : 'photo'
    const selectedProduct = isBusinessMode ? products.find((product) => product.id === productId) : undefined
    const chosenProduct = selectedProduct ? {
      ...selectedProduct,
      quantityEnabled,
      sizes: sizesEnabled ? options(sizesInput) : undefined,
      colors: colorsEnabled ? options(colorsInput) : undefined,
    } : undefined
    const combinedCaption = `${safeCaption} ${tags.join(' ')}`.trim()
    const hashtags = Array.from(new Set(combinedCaption.match(/#[\p{L}\p{N}_]+/gu) ?? []))
    onCreate({
      id: crypto.randomUUID(),
      author: { ...currentFeedUser, isBusinessMode },
      mediaType,
      mediaUrls: previewUrls,
      durationSeconds: mediaType === 'video' ? videoDuration : undefined,
      caption: sanitizeUserInput(combinedCaption),
      hashtags,
      likesCount: 0,
      commentsCount: 0,
      repostsCount: 0,
      isLiked: false,
      isReposted: false,
      isSponsored: false,
      taggedProduct: chosenProduct,
    })
    previewUrls.forEach((url) => URL.revokeObjectURL(url))
    setFiles([])
    setPreviewUrls([])
    onClose()
  }

  const close = () => {
    previewUrls.forEach((url) => URL.revokeObjectURL(url))
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[70] grid w-full max-w-[100vw] place-items-center overflow-x-hidden bg-black/65 p-4 backdrop-blur-sm" dir="ltr" onClick={close}>
      <section aria-labelledby="create-post-title" aria-modal="true" className="max-h-[90dvh] w-full max-w-[100vw] overflow-y-auto rounded-2xl border border-[var(--app-border)] bg-[var(--app-background)] shadow-2xl sm:max-w-xl" dir="ltr" onClick={(event) => event.stopPropagation()} role="dialog">
        <header className="flex items-center justify-between border-b border-[var(--app-border)] px-5 py-4"><h2 className="text-lg font-bold" id="create-post-title">{text.title}</h2><button aria-label="Close" className="grid size-9 place-items-center rounded-full text-[var(--app-muted)] hover:bg-[var(--app-surface)]" onClick={close} type="button"><X size={18} /></button></header>
        <form className="space-y-5 p-5" onSubmit={submit}>
          <div>
            <button className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--app-border)] bg-[var(--app-surface)] text-sm font-semibold hover:border-[#3B82F6] hover:text-[#3B82F6]" onClick={() => inputRef.current?.click()} type="button"><ImagePlus size={18} />{text.media}</button>
            <input accept="image/*,video/*" className="hidden" multiple onChange={selectFiles} ref={inputRef} type="file" />
            <p className="mt-2 text-xs text-[var(--app-muted)]">{text.limit}</p>
            {previewUrls.length > 0 && <div className="mt-3 grid grid-cols-3 gap-2">{previewUrls.map((url, index) => files[index]?.type.startsWith('video/') ? <video className="aspect-square w-full rounded-lg bg-black object-cover" key={url} muted src={url} /> : <img alt="" className="aspect-square w-full rounded-lg object-cover" key={url} src={url} />)}</div>}
          </div>
          <label className="block text-sm font-semibold">{text.caption}<textarea className="mt-2 min-h-24 w-full resize-y rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-sm font-normal outline-none focus:border-[#3B82F6]" dir="auto" maxLength={2000} onChange={(event) => setCaption(sanitizeUserInput(event.target.value, 2000))} placeholder={text.placeholder} value={caption} /></label>
          <section>
            <p className="text-sm font-semibold">{text.hashtags} <span className="text-xs font-normal text-[var(--app-muted)]">{tags.length}/10</span></p>
            <div className="mt-2 flex gap-2"><input className="min-h-11 min-w-0 flex-1 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm outline-none focus:border-[#3B82F6]" dir="auto" onChange={(event) => setTagInput(sanitizeUserInput(event.target.value, 40))} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addTag(tagInput) } }} placeholder={text.addTag} value={tagInput} /><button aria-label={text.addTag} className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#3B82F6] text-white" onClick={() => addTag(tagInput)} type="button"><Plus size={17} /></button></div>
            <div className="mt-2 flex flex-wrap gap-2">{tags.map((tag) => <button className="rounded-full bg-[#3B82F6]/12 px-3 py-1 text-xs font-semibold text-[#3B82F6]" key={tag} onClick={() => setTags((current) => current.filter((item) => item !== tag))} type="button">{tag} ×</button>)}</div>
            <p className="mt-3 text-xs text-[var(--app-muted)]">{text.suggestions}</p><ol className="mt-2 space-y-1">{trending.map(([tag, count], index) => <li key={tag}><button className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-[var(--app-surface)]" onClick={() => addTag(tag)} type="button"><span className="w-5 text-xs text-[var(--app-muted)]">{index + 1}</span><span className="flex-1 text-[#3B82F6]">{tag}</span><span className="text-xs text-[var(--app-muted)]">({count.toLocaleString('en-US')})</span></button></li>)}</ol>
          </section>
          {isBusinessMode && <div><label className="block text-sm font-semibold">{text.product}<select className="mt-2 min-h-11 w-full rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-sm" onChange={(event) => setProductId(event.target.value)} value={productId}><option value="">—</option>{products.map((product) => <option key={product.id} value={product.id}>{product.title} · {product.priceTND.toFixed(3)} TND</option>)}</select></label>          {productId && <fieldset className="mt-3 space-y-3 rounded-xl bg-[var(--app-surface)] p-4"><legend className="text-xs font-semibold">{text.product}</legend><label className="flex items-center gap-2 text-sm"><input checked={quantityEnabled} className="accent-[#3B82F6]" onChange={(event) => setQuantityEnabled(event.target.checked)} type="checkbox" />{text.quantity}</label><label className="flex items-center gap-2 text-sm"><input checked={sizesEnabled} className="accent-[#3B82F6]" onChange={(event) => setSizesEnabled(event.target.checked)} type="checkbox" />{text.sizes}</label>{sizesEnabled && <input aria-label={text.sizes} className="min-h-11 w-full rounded-lg border border-[var(--app-border)] bg-[var(--app-background)] px-3 text-sm" dir="auto" maxLength={500} onChange={(event) => setSizesInput(sanitizeUserInput(event.target.value, 500))} placeholder={text.sizesPlaceholder} value={sizesInput} />}<label className="flex items-center gap-2 text-sm"><input checked={colorsEnabled} className="accent-[#3B82F6]" onChange={(event) => setColorsEnabled(event.target.checked)} type="checkbox" />{text.colors}</label>{colorsEnabled && <input aria-label={text.colors} className="min-h-11 w-full rounded-lg border border-[var(--app-border)] bg-[var(--app-background)] px-3 text-sm" dir="auto" maxLength={500} onChange={(event) => setColorsInput(sanitizeUserInput(event.target.value, 500))} placeholder={text.colorsPlaceholder} value={colorsInput} />}</fieldset>}</div>}
          {error && <p className="text-sm text-rose-400" role="alert">{error}</p>}
          <div className="flex justify-end gap-2"><button className="min-h-10 rounded-lg border border-[var(--app-border)] px-4 text-sm font-semibold" onClick={close} type="button">{text.cancel}</button><button className="min-h-10 rounded-lg bg-[#3B82F6] px-5 text-sm font-bold text-white hover:bg-blue-500" type="submit">{text.publish}</button></div>
        </form>
      </section>
    </div>
  )
}

export default CreatePostModal
