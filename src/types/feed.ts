export type CreatePostDraft = {
  caption: string
  hashtags: string[]
  files: File[]
  mediaType: 'video' | 'photo'
  durationSeconds?: number
  taggedProductId?: string
}
