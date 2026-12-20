export { TUNISIAN_WILAYAS as tunisianWilayas } from './tunisiaData'

export type ProfilePost = {
  id: number
  type: 'video' | 'photo'
  image: string
  caption: string
  likes: number
  views?: number
}

export type ProfileData = {
  name: string
  username: string
  bio: string
  wilaya: string
  followers: number
  following: number
  business: boolean
  hasActiveStory: boolean
  avatar: string
  highlights: { title: string; image: string }[]
  posts: ProfilePost[]
}

export const profileMockData: ProfileData = {
  name: 'Yasmine Ben Salem',
  username: 'yasmine.creates',
  bio: 'Visual storyteller sharing little moments and big places across Tunisia. ✨',
  wilaya: 'Tunis, Tunisia',
  followers: 842,
  following: 316,
  business: true,
  hasActiveStory: true,
  avatar:
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=320&q=85',
  highlights: [
    {
      title: 'Sidi Bou',
      image:
        'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=240&q=80',
    },
    {
      title: 'Daily',
      image:
        'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=240&q=80',
    },
    {
      title: 'On set',
      image:
        'https://images.unsplash.com/photo-1492619375914-88005aa9e8fb?auto=format&fit=crop&w=240&q=80',
    },
    {
      title: 'Summer',
      image:
        'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=240&q=80',
    },
  ],
  posts: [
    {
      id: 1,
      type: 'video',
      image:
        'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=720&q=85',
      caption: 'A slow morning in Sidi Bou Said 💙',
      likes: 1842,
      views: 12800,
    },
    {
      id: 2,
      type: 'photo',
      image:
        'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=720&q=85',
      caption: 'Blue doors and brighter days.',
      likes: 968,
    },
    {
      id: 3,
      type: 'video',
      image:
        'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=720&q=85',
      caption: 'Weekend somewhere by the sea.',
      likes: 1264,
      views: 9400,
    },
    {
      id: 4,
      type: 'photo',
      image:
        'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=720&q=85',
      caption: 'The coast, just before sunset.',
      likes: 742,
    },
    {
      id: 5,
      type: 'video',
      image:
        'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=720&q=85',
      caption: 'A little escape into the mountains.',
      likes: 1536,
      views: 6200,
    },
    {
      id: 6,
      type: 'photo',
      image:
        'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=720&q=85',
      caption: 'Golden hour kind of day.',
      likes: 915,
    },
  ],
}

export const tunisianGifts = [
  { name: 'Arabic Coffee', icon: '☕', coins: 10 },
  { name: 'Jasmine', icon: '🌼', coins: 20 },
  { name: 'Hookah', icon: '🪔', coins: 50 },
  { name: 'Desert Falcon', icon: '🦅', coins: 100 },
  { name: 'Carthage Star', icon: '⭐', coins: 250 },
  { name: 'Hannibal Crown', icon: '👑', coins: 500 },
] as const

export const coinsToTnd = (coins: number) => (coins * 0.1).toFixed(2)

