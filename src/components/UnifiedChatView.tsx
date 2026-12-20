import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, Image, MessageCircle, Mic, Package, Paperclip, Send, X } from 'lucide-react'
import type { Locale } from '../pages/authContent'
import type { StoreProduct } from '../types/store'
import { supabase } from '../lib/supabase'

export type ChatContact = {
  id: string
  name: string
  handle: string
  avatar: string
}

export type ChatThread = {
  merchantId: string
  merchantName: string
  merchantHandle: string
  merchantAvatar: string
  product: StoreProduct | null
  initialMessage: string
}

type UnifiedChatViewProps = {
  contacts: ChatContact[]
  initialThread: ChatThread | null
  locale: Locale
  userId: string | null
  onClose: () => void
}

const copy = {
  EN: {
    title: 'Messages',
    inbox: 'Your conversations',
    choose: 'Your Supabase conversations appear here.',
    empty: 'No conversations yet.',
    loading: 'Loading conversations…',
    loadError: 'Unable to load your conversations.',
    back: 'Back to conversations',
    close: 'Back to feed',
    product: 'Product card',
    ready: 'Ready to send',
    placeholder: 'Write a message…',
    send: 'Send',
    sent: 'Message sent.',
    emptyMessage: 'Write a message or include the product card.',
    chatNotReady: 'The conversation is not ready yet. Please try again.',
    realtimeError: 'Real-time chat connection failed.',
  },
  FR: {
    title: 'Messages',
    inbox: 'Vos conversations',
    choose: 'Vos conversations Supabase apparaîtront ici.',
    empty: 'Aucune conversation pour le moment.',
    loading: 'Chargement des conversations…',
    loadError: 'Impossible de charger vos conversations.',
    back: 'Retour aux conversations',
    close: 'Retour au fil',
    product: 'Fiche produit',
    ready: 'Prête à envoyer',
    placeholder: 'Écrire un message…',
    send: 'Envoyer',
    sent: 'Message envoyé.',
    emptyMessage: 'Écrivez un message ou ajoutez la fiche produit.',
    chatNotReady: 'La conversation n’est pas encore prête. Veuillez réessayer.',
    realtimeError: 'La connexion de messagerie en temps réel a échoué.',
  },
  AR: {
    title: 'الرسائل',
    inbox: 'محادثاتك',
    choose: 'ستظهر محادثاتك من Supabase هنا.',
    empty: 'لا توجد محادثات بعد.',
    loading: 'جارٍ تحميل المحادثات…',
    loadError: 'تعذر تحميل محادثاتك.',
    back: 'العودة إلى المحادثات',
    close: 'العودة إلى الخلاصة',
    product: 'بطاقة المنتج',
    ready: 'جاهزة للإرسال',
    placeholder: 'اكتب رسالة…',
    send: 'إرسال',
    sent: 'تم إرسال الرسالة.',
    emptyMessage: 'اكتب رسالة أو أرفق بطاقة المنتج.',
    chatNotReady: 'المحادثة غير جاهزة بعد. يرجى المحاولة مرة أخرى.',
    realtimeError: 'تعذر الاتصال بالدردشة الفورية.',
  },
} satisfies Record<Locale, Record<string, string>>

type ChatMessage = {
  id: string
  text: string
  product: StoreProduct | null
  senderId?: string
}

type ConversationPreview = {
  id: string
  contact: ChatContact
  lastMessage: string
  updatedAt: string
}

export default function UnifiedChatView({
  contacts,
  initialThread,
  locale,
  userId,
  onClose,
}: UnifiedChatViewProps) {
  const text = copy[locale]
  const [thread, setThread] = useState(initialThread)
  const [draft, setDraft] = useState(initialThread?.initialMessage ?? '')
  const [attachedProduct, setAttachedProduct] = useState(initialThread?.product ?? null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [conversations, setConversations] = useState<ConversationPreview[]>([])
  const [isLoadingInbox, setIsLoadingInbox] = useState(false)
  const [inboxError, setInboxError] = useState('')
  const [notice, setNotice] = useState('')
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const imageInputRef = useRef<HTMLInputElement>(null)
  const docInputRef = useRef<HTMLInputElement>(null)

  const uploadAndSendFile = async (file: File) => {
    if (!userId || !conversationId) {
      setNotice(text.chatNotReady)
      return
    }
    setIsSending(true)
    try {
      const ext = file.name.split('.').pop() || 'bin'
      const filePath = `${userId}/${Date.now()}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('media')
        .upload(filePath, file, { upsert: true, contentType: file.type })
      if (uploadError) throw uploadError
      const { data: urlData } = supabase.storage.from('media').getPublicUrl(filePath)
      const publicUrl = urlData.publicUrl

      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: userId,
          content: publicUrl,
        })
        .select('*')
        .single()
      if (error) throw error
      const savedMessage = mapChatMessage(data)
      if (savedMessage) {
        setMessages((current) =>
          current.some((item) => item.id === savedMessage.id) ? current : [...current, savedMessage],
        )
      }
      setNotice(text.sent)
    } catch (error) {
      console.error('Failed to upload file in chat', error)
      setNotice(error instanceof Error ? error.message : String(error))
    } finally {
      setIsSending(false)
    }
  }

  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      mediaRecorderRef.current = recorder
      audioChunksRef.current = []
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data)
      }
      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        const file = new File([audioBlob], `voice-${Date.now()}.webm`, { type: 'audio/webm' })
        await uploadAndSendFile(file)
        stream.getTracks().forEach((track) => track.stop())
      }
      recorder.start()
      setIsRecording(true)
    } catch (err) {
      console.error('Voice recording not supported or permitted', err)
      setNotice('Microphone access denied or unsupported.')
    }
  }

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
  }
  const threadMerchantId = thread?.merchantId
  const contactsKey = contacts.map((contact) => `${contact.id}:${contact.name}:${contact.handle}:${contact.avatar}`).join(',')
  const contactsById = useMemo(
    () => new Map(contacts.map((contact) => [contact.id, contact])),
    [contacts],
  )

  useEffect(() => {
    if (thread || !userId) {
      setConversations([])
      return
    }

    let active = true
    const loadInbox = async () => {
      setIsLoadingInbox(true)
      setInboxError('')
      const { data: rows, error } = await supabase
        .from('conversations')
        .select('id, participant_ids, created_at')
        .contains('participant_ids', [userId])
      if (error) throw error
      const conversations = (rows ?? []).flatMap((value) => {
        const row = value as Record<string, unknown>
        const id = typeof row.id === 'string' || typeof row.id === 'number' ? String(row.id) : ''
        const participants = Array.isArray(row.participant_ids)
          ? row.participant_ids.filter((participant): participant is string => typeof participant === 'string')
          : []
        const counterpartId = participants.find((participant) => participant !== userId)
        if (!id || !counterpartId) return []
        const contact = contactsById.get(counterpartId) ?? {
          id: counterpartId,
          name: counterpartId,
          handle: counterpartId,
          avatar: '',
        }
        return [{ id, contact, lastMessage: '', updatedAt: String(row.created_at ?? '') }]
      })
      if (!active) return

      const ids = conversations.map((conversation) => conversation.id)
      if (ids.length) {
        const { data: messageRows, error: messageError } = await supabase
          .from('messages')
          .select('conversation_id, content, created_at')
          .in('conversation_id', ids)
          .order('created_at', { ascending: false })
        if (messageError) throw messageError
        for (const value of messageRows ?? []) {
          const row = value as Record<string, unknown>
          const conversation = conversations.find((item) => item.id === String(row.conversation_id))
          if (!conversation || conversation.lastMessage) continue
          conversation.lastMessage = typeof row.content === 'string' ? row.content : ''
          conversation.updatedAt = String(row.created_at ?? conversation.updatedAt)
        }
      }

      if (!active) return
      setConversations(conversations.sort((left, right) =>
        right.updatedAt.localeCompare(left.updatedAt),
      ))
    }
    void loadInbox()
      .catch((error: unknown) => {
        if (!active) return
        console.error('Unable to load Supabase conversations.', error)
        setInboxError(error instanceof Error ? error.message : text.loadError)
        setConversations([])
      })
      .finally(() => {
        if (active) setIsLoadingInbox(false)
      })
    return () => {
      active = false
    }
  }, [thread, userId, contacts, contactsKey, contactsById, text.loadError])

  useEffect(() => {
    if (!threadMerchantId || !userId) return

    let active = true
    let channel: ReturnType<typeof supabase.channel> | undefined
    const loadConversation = async () => {
      const { data: existing, error: findError } = await supabase
        .from('conversations')
        .select('id')
        .contains('participant_ids', [userId])
        .contains('participant_ids', [threadMerchantId])
        .maybeSingle()
      if (findError) throw findError

      const conversationResult = existing
        ? { data: existing, error: null }
        : await supabase
            .from('conversations')
            .insert({ participant_ids: [userId, threadMerchantId] })
            .select('id')
            .single()
      if (conversationResult.error) throw conversationResult.error
      const conversationId = String(conversationResult.data.id)
      if (!active) return
      setConversationId(conversationId)

      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
      if (error) throw error
      if (!active) return

      // Mark unread messages as read
      await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('conversation_id', conversationId)
        .neq('sender_id', userId)
      if (!active) return
      setMessages((data ?? []).flatMap((row) => {
        const message = mapChatMessage(row)
        return message ? [message] : []
      }))

      channel = supabase
        .channel(`nextera-messages-${conversationId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `conversation_id=eq.${conversationId}`,
          },
          (payload) => {
            const message = mapChatMessage(payload.new)
            if (!message) return
            setMessages((current) =>
              current.some((item) => item.id === message.id) ? current : [...current, message],
            )
          },
        )
        .subscribe((status) => {
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            setNotice(text.realtimeError)
          }
        })
    }

    void loadConversation().catch((error: unknown) => {
      if (!active) return
      console.error('Unable to load the Supabase conversation.', error)
      setNotice(error instanceof Error ? error.message : String(error))
    })
    return () => {
      active = false
      if (channel) void supabase.removeChannel(channel)
    }
  }, [threadMerchantId, text.realtimeError, userId])

  const openContact = (contact: ChatContact) => {
    setConversationId(null)
    setThread({
      merchantId: contact.id,
      merchantName: contact.name,
      merchantHandle: contact.handle,
      merchantAvatar: contact.avatar,
      product: null,
      initialMessage: '',
    })
    setDraft('')
    setAttachedProduct(null)
    setMessages([])
    setNotice('')
  }

  const submitMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const message = draft.trim()
    if (!thread || (!message && !attachedProduct)) {
      setNotice(text.emptyMessage)
      return
    }

    if (!userId || !conversationId) {
      setNotice(text.chatNotReady)
      return
    }

    setIsSending(true)
    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: userId,
          content: message,
          ...(attachedProduct ? { product: attachedProduct } : {}),
        })
        .select('*')
        .single()
      if (error) throw error
      const savedMessage = mapChatMessage(data)
      if (savedMessage) {
        setMessages((current) =>
          current.some((item) => item.id === savedMessage.id) ? current : [...current, savedMessage],
        )
      }
      setDraft('')
      setAttachedProduct(null)
      setNotice(text.sent)
    } catch (error) {
      console.error('Unable to send the Supabase message.', error)
      setNotice(error instanceof Error ? error.message : String(error))
    } finally {
      setIsSending(false)
    }
  }

  return (
    <section
      aria-label={text.title}
      className="mx-auto flex h-[calc(100dvh-11.5rem)] min-h-[24rem] w-full min-w-0 max-w-5xl flex-col overflow-hidden border-x border-[var(--app-border)] bg-[var(--app-background)] md:h-[calc(100dvh-4rem)]"
      dir="ltr"
    >
      <header className="flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--app-border)] px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          {thread && (
            <button
              aria-label={text.back}
              className="grid size-10 shrink-0 place-items-center rounded-full text-[var(--app-muted)] hover:bg-[var(--app-surface)]"
              onClick={() => {
                setThread(null)
                setNotice('')
              }}
              type="button"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          {thread ? (
            <>
              <img alt="" className="size-9 shrink-0 rounded-full object-cover" src={thread.merchantAvatar} />
              <div className="min-w-0">
                <h1 className="truncate text-sm font-bold">{thread.merchantName}</h1>
                <p className="truncate text-xs text-[var(--app-muted)]">@{thread.merchantHandle}</p>
              </div>
            </>
          ) : (
            <h1 className="truncate text-lg font-bold">{text.title}</h1>
          )}
        </div>
        <button
          aria-label={text.close}
          className="grid size-10 shrink-0 place-items-center rounded-full text-[var(--app-muted)] hover:bg-[var(--app-surface)]"
          onClick={onClose}
          type="button"
        >
          <X size={18} />
        </button>
      </header>

      {!thread ? (
        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
          <h2 className="mb-1 text-sm font-semibold">{text.inbox}</h2>
          <p className="mb-4 text-xs text-[var(--app-muted)]">{text.choose}</p>
          {isLoadingInbox && <p aria-live="polite" className="py-8 text-center text-sm text-[var(--app-muted)]">{text.loading}</p>}
          {inboxError && <p className="rounded-xl border border-rose-400/30 bg-rose-400/5 p-4 text-sm text-rose-300" role="alert">{inboxError}</p>}
          {conversations.length > 0 ? (
            <div className="space-y-2">
              {conversations.map((conversation) => (
                <button
                  className="flex min-h-16 w-full min-w-0 items-center gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3 text-left transition hover:border-[#3B82F6]/60"
                  key={conversation.id}
                  onClick={() => openContact(conversation.contact)}
                  type="button"
                >
                  <img alt="" className="size-10 shrink-0 rounded-full object-cover" src={conversation.contact.avatar} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{conversation.contact.name}</span>
                    <span className="mt-0.5 block truncate text-xs text-[var(--app-muted)]">{conversation.lastMessage || `@${conversation.contact.handle}`}</span>
                  </span>
                  <MessageCircle className="shrink-0 text-[#3B82F6]" size={17} />
                </button>
              ))}
            </div>
          ) : !isLoadingInbox && !inboxError ? (
            <p className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 text-sm text-[var(--app-muted)]">{text.empty}</p>
          ) : null}
        </div>
      ) : (
        <>
          <div aria-live="polite" className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 sm:p-5">
            {messages.map((message) => (
              <div className={`${message.senderId === userId ? 'ml-auto rounded-br-sm bg-[#3B82F6] text-white' : 'mr-auto rounded-bl-sm bg-[var(--app-surface)]'} max-w-[90%] rounded-2xl p-3 text-sm sm:max-w-[75%]`} key={message.id}>
                {message.product && <ProductMessageCard product={message.product} label={text.product} />}
                {message.text && <p className="mt-2 whitespace-pre-wrap break-words">{message.text}</p>}
              </div>
            ))}
          </div>
          <form className="shrink-0 border-t border-[var(--app-border)] p-3 sm:p-4" onSubmit={submitMessage}>
            {attachedProduct && (
              <div className="mb-3 flex min-w-0 items-center gap-3 rounded-xl border border-[#3B82F6]/40 bg-[#3B82F6]/5 p-2.5">
                <Package className="shrink-0 text-[#3B82F6]" size={18} />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold text-[#3B82F6]">{text.product} · {text.ready}</p>
                  <p className="truncate text-sm font-medium">{attachedProduct.title}</p>
                </div>
              </div>
            )}
            <div className="flex min-w-0 items-end gap-2">
              <input
                accept="image/*,video/*"
                className="sr-only"
                onChange={(e) => e.target.files?.[0] && void uploadAndSendFile(e.target.files[0])}
                ref={imageInputRef}
                type="file"
              />
              <input
                accept=".pdf,.doc,.docx,.txt,application/*"
                className="sr-only"
                onChange={(e) => e.target.files?.[0] && void uploadAndSendFile(e.target.files[0])}
                ref={docInputRef}
                type="file"
              />
              <div className="flex shrink-0 items-center gap-1">
                <button
                  aria-label="Upload Image or Video"
                  className="grid size-11 place-items-center rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-muted)] transition hover:text-[#3B82F6]"
                  onClick={() => imageInputRef.current?.click()}
                  type="button"
                >
                  <Image size={18} />
                </button>
                <button
                  aria-label={isRecording ? 'Stop Recording' : 'Voice Recording'}
                  className={`grid size-11 place-items-center rounded-xl border transition ${isRecording ? 'border-rose-500 bg-rose-500/10 text-rose-500 animate-pulse' : 'border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-muted)] hover:text-[#3B82F6]'}`}
                  onClick={() => (isRecording ? stopVoiceRecording() : void startVoiceRecording())}
                  type="button"
                >
                  <Mic size={18} />
                </button>
                <button
                  aria-label="Upload Document"
                  className="grid size-11 place-items-center rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-muted)] transition hover:text-[#3B82F6]"
                  onClick={() => docInputRef.current?.click()}
                  type="button"
                >
                  <Paperclip size={18} />
                </button>
              </div>
              <textarea
                aria-label={text.placeholder}
                className="max-h-32 min-h-11 min-w-0 flex-1 resize-y rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2.5 text-sm outline-none focus:border-[#3B82F6]"
                dir="auto"
                onChange={(event) => {
                  setDraft(event.target.value)
                  setNotice('')
                }}
                placeholder={text.placeholder}
                value={draft}
              />
              <button
                aria-label={text.send}
                className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#3B82F6] text-white transition hover:bg-blue-500"
                disabled={!conversationId || isSending}
                type="submit"
              >
                <Send size={17} />
              </button>
            </div>
            {notice && <p className="mt-2 text-xs text-[var(--app-muted)]" role="status">{notice}</p>}
          </form>
        </>
      )}
    </section>
  )
}

function mapChatMessage(value: unknown): ChatMessage | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  if (typeof row.id !== 'string') return null
  const productValue = row.product
  const productRow = productValue && typeof productValue === 'object'
    ? productValue as Partial<StoreProduct>
    : null
  const product = productRow &&
    typeof productRow.id === 'string' &&
    typeof productRow.title === 'string' &&
    typeof productRow.price === 'number' &&
    Array.isArray(productRow.media)
    ? productRow as StoreProduct
    : null
  return {
    id: row.id,
    text: typeof row.content === 'string' ? row.content : '',
    product,
    senderId: typeof row.sender_id === 'string' ? row.sender_id : undefined,
  }
}

function ProductMessageCard({ product, label }: { product: StoreProduct; label: string }) {
  const image = product.media[0]?.url
  return (
    <div className="flex min-w-0 gap-2 rounded-xl bg-white/10 p-2">
      {image && <img alt="" className="size-14 shrink-0 rounded-lg object-cover" src={image} />}
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-white/75">{label}</p>
        <p className="mt-1 break-words text-xs font-semibold">{product.title}</p>
        <p className="mt-1 text-xs">{product.price.toFixed(3)} DT</p>
      </div>
    </div>
  )
}
