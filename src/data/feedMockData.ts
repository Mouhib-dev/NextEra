export { TUNISIAN_WILAYAS as tunisianWilayas } from './tunisiaData'

export type PostAuthor = {
  id: string
  name: string
  handle: string
  avatar: string
  isVerified: boolean
  isBusinessMode: boolean
}

export type TaggedProduct = {
  id: string
  title: string
  priceTND: number
  images: string[]
  description: string
  stockStatus: 'in-stock' | 'low-stock' | 'out-of-stock'
  quantityEnabled?: boolean
  hasSizes?: boolean
  hasColors?: boolean
  sizes?: string[]
  colors?: string[]
}

export type PostItem = {
  id: string
  author: PostAuthor
  mediaType: 'video' | 'photo'
  mediaUrls: string[]
  durationSeconds?: number
  caption: string
  hashtags: string[]
  likesCount: number
  commentsCount: number
  repostsCount: number
  viewsCount?: number
  isLiked: boolean
  isReposted: boolean
  repostedBy?: string
  isSponsored: boolean
  taggedProduct?: TaggedProduct
}

const videoSample =
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'

export const feedMockData: PostItem[] = [
  {
    id: 'profile-1',
    author: {
      id: 'yasmine',
      name: 'Yasmine Ben Salem',
      handle: 'yasmine.creates',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=85',
      isVerified: true,
      isBusinessMode: true,
    },
    mediaType: 'video',
    mediaUrls: [videoSample],
    durationSeconds: 42,
    caption: 'A slow morning in Sidi Bou Said 💙 #سيدي_بوعلي #تونس #ModeTunisie',
    hashtags: ['#تونس', '#سيدي_بوعلي', '#سوسة', '#ModeTunisie'],
    likesCount: 1842,
    commentsCount: 38,
    repostsCount: 12,
    viewsCount: 34800,
    isLiked: false,
    isReposted: false,
    isSponsored: false,
  },
  {
    id: 'tech-tn-video',
    author: {
      id: 'mariem-tech',
      name: 'Mariem Ben Youssef',
      handle: 'mariem.builds.tn',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=85',
      isVerified: false,
      isBusinessMode: false,
    },
    mediaType: 'video',
    mediaUrls: [videoSample],
    durationSeconds: 34,
    caption: 'A behind-the-scenes look at the next Tunisian tech idea. #TechTN #تونس',
    hashtags: ['#TechTN', '#تونس'],
    likesCount: 3280,
    commentsCount: 116,
    repostsCount: 48,
    viewsCount: 87200,
    isLiked: false,
    isReposted: false,
    isSponsored: false,
  },
  {
    id: 'soumaya-market',
    author: {
      id: 'soumaya',
      name: 'Soumaya Trabelsi',
      handle: 'soumaya.ceramics',
      avatar: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=160&q=85',
      isVerified: false,
      isBusinessMode: true,
    },
    mediaType: 'photo',
    mediaUrls: [
      'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=1080&q=85',
      'https://images.unsplash.com/photo-1493106641515-6b5631de4bb9?auto=format&fit=crop&w=1080&q=85',
      'https://images.unsplash.com/photo-1576021182211-9ea8dced3690?auto=format&fit=crop&w=1080&q=85',
    ],
    caption: 'Hand-shaped in Sousse, finished with a little sunshine. #مشاريع_تونسية #سوسة',
    hashtags: ['#مشاريع_تونسية', '#سوسة', '#صنع_في_تونس'],
    likesCount: 693,
    commentsCount: 24,
    repostsCount: 8,
    viewsCount: 12100,
    isLiked: true,
    isReposted: false,
    isSponsored: true,
    repostedBy: 'Amira Khelifi',
    taggedProduct: {
      id: 'soumaya-cup',
      title: 'Sousse stoneware cup',
      priceTND: 38,
      images: [
        'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=1080&q=85',
        'https://images.unsplash.com/photo-1493106641515-6b5631de4bb9?auto=format&fit=crop&w=1080&q=85',
      ],
      description: 'A hand-finished stoneware cup made in a small Sousse studio. Each piece has its own glaze and character.',
      stockStatus: 'low-stock',
      quantityEnabled: true,
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Sand', 'Ocean blue', 'Terracotta'],
    },
  },
  {
    id: 'profile-2',
    author: {
      id: 'yasmine',
      name: 'Yasmine Ben Salem',
      handle: 'yasmine.creates',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=85',
      isVerified: true,
      isBusinessMode: true,
    },
    mediaType: 'photo',
    mediaUrls: ['https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1080&q=85'],
    caption: 'Blue doors and brighter days. #سيدي_بوعلي #تونس',
    hashtags: ['#سيدي_بوعلي', '#تونس'],
    likesCount: 968,
    commentsCount: 21,
    repostsCount: 4,
    viewsCount: 18600,
    isLiked: false,
    isReposted: false,
    isSponsored: false,
    taggedProduct: {
      id: 'yasmine-print',
      title: 'Sidi Bou art print',
      priceTND: 32,
      images: ['https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1080&q=85'],
      description: 'A locally printed art card inspired by the blue doors and white walls of Sidi Bou Said.',
      stockStatus: 'in-stock',
      quantityEnabled: true,
      sizes: ['A5', 'A4'],
      colors: ['Blue', 'White'],
    },
  },
  {
    id: 'amine-food',
    author: {
      id: 'amine',
      name: 'Amine Gharbi',
      handle: 'amine.eats.tn',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=85',
      isVerified: true,
      isBusinessMode: false,
    },
    mediaType: 'video',
    mediaUrls: [videoSample],
    durationSeconds: 58,
    caption: 'Ojja merguez, the Sunday way in Tunis 🍳 #تونس #أكلات_تونسية',
    hashtags: ['#تونس', '#أكلات_تونسية', '#صفاقس'],
    likesCount: 2310,
    commentsCount: 76,
    repostsCount: 31,
    viewsCount: 54200,
    isLiked: false,
    isReposted: false,
    isSponsored: false,
    repostedBy: 'Nour Ben Amor',
  },
  {
    id: 'nour-handmade',
    author: {
      id: 'nour',
      name: 'Nour Ben Amor',
      handle: 'nour.handmade',
      avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=160&q=85',
      isVerified: false,
      isBusinessMode: true,
    },
    mediaType: 'photo',
    mediaUrls: [
      'https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=1080&q=85',
      'https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1080&q=85',
    ],
    caption: 'A little piece of Tunisian craft, made slowly in Nabeul. #نابل #مشاريع_تونسية',
    hashtags: ['#نابل', '#مشاريع_تونسية', '#صنع_في_تونس'],
    likesCount: 1542,
    commentsCount: 51,
    repostsCount: 19,
    viewsCount: 27100,
    isLiked: false,
    isReposted: false,
    isSponsored: false,
    taggedProduct: {
      id: 'nour-earrings',
      title: 'Dune earrings',
      priceTND: 54,
      images: [
        'https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=1080&q=85',
        'https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1080&q=85',
      ],
      description: 'Lightweight statement earrings inspired by the warm tones of Tunisian pottery.',
      stockStatus: 'in-stock',
      quantityEnabled: true,
      colors: ['Gold', 'Silver'],
    },
  },
  {
    id: 'artisanat-video',
    author: {
      id: 'nour',
      name: 'Nour Ben Amor',
      handle: 'nour.handmade',
      avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=160&q=85',
      isVerified: false,
      isBusinessMode: true,
    },
    mediaType: 'video',
    mediaUrls: [videoSample],
    durationSeconds: 29,
    caption: 'From raw clay to a handmade piece in Nabeul. #Artisanat #نابل',
    hashtags: ['#Artisanat', '#نابل'],
    likesCount: 2140,
    commentsCount: 84,
    repostsCount: 34,
    viewsCount: 46300,
    isLiked: false,
    isReposted: false,
    isSponsored: false,
  },
  {
    id: 'kais-coast',
    author: {
      id: 'kais',
      name: 'Kais Ben Youssef',
      handle: 'kais.outside',
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=160&q=85',
      isVerified: false,
      isBusinessMode: false,
    },
    mediaType: 'video',
    mediaUrls: [videoSample],
    durationSeconds: 27,
    caption: 'The coast before the city wakes up. #المنستير #تونس',
    hashtags: ['#المنستير', '#تونس', '#سوسة'],
    likesCount: 488,
    commentsCount: 11,
    repostsCount: 3,
    viewsCount: 9800,
    isLiked: false,
    isReposted: false,
    isSponsored: false,
  },
  {
    id: 'profile-3',
    author: {
      id: 'yasmine',
      name: 'Yasmine Ben Salem',
      handle: 'yasmine.creates',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=85',
      isVerified: true,
      isBusinessMode: true,
    },
    mediaType: 'video',
    mediaUrls: [videoSample],
    durationSeconds: 36,
    caption: 'Weekend somewhere by the sea. #سوسة #تونس',
    hashtags: ['#سوسة', '#تونس'],
    likesCount: 1264,
    commentsCount: 29,
    repostsCount: 9,
    viewsCount: 31400,
    isLiked: false,
    isReposted: false,
    isSponsored: false,
  },
  {
    id: 'promo-cod-video',
    author: {
      id: 'soumaya',
      name: 'Soumaya Trabelsi',
      handle: 'soumaya.ceramics',
      avatar: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=160&q=85',
      isVerified: false,
      isBusinessMode: true,
    },
    mediaType: 'video',
    mediaUrls: [videoSample],
    durationSeconds: 26,
    caption: 'Tunisian craft, delivered with cash on delivery. #PromoCOD #سوسة',
    hashtags: ['#PromoCOD', '#سوسة'],
    likesCount: 1780,
    commentsCount: 63,
    repostsCount: 26,
    viewsCount: 35900,
    isLiked: false,
    isReposted: false,
    isSponsored: false,
  },
  {
    id: 'profile-4',
    author: {
      id: 'yasmine',
      name: 'Yasmine Ben Salem',
      handle: 'yasmine.creates',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=85',
      isVerified: true,
      isBusinessMode: true,
    },
    mediaType: 'photo',
    mediaUrls: ['https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1080&q=85'],
    caption: 'The coast, just before sunset. #تونس #سوسة',
    hashtags: ['#تونس', '#سوسة'],
    likesCount: 742,
    commentsCount: 14,
    repostsCount: 2,
    viewsCount: 8300,
    isLiked: false,
    isReposted: false,
    isSponsored: false,
  },
  {
    id: 'profile-5',
    author: {
      id: 'yasmine',
      name: 'Yasmine Ben Salem',
      handle: 'yasmine.creates',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=85',
      isVerified: true,
      isBusinessMode: true,
    },
    mediaType: 'video',
    mediaUrls: [videoSample],
    durationSeconds: 51,
    caption: 'A little escape into the mountains. #تونس #مشاريع_تونسية',
    hashtags: ['#تونس', '#مشاريع_تونسية'],
    likesCount: 1536,
    commentsCount: 33,
    repostsCount: 10,
    viewsCount: 22300,
    isLiked: false,
    isReposted: false,
    isSponsored: false,
  },
  {
    id: 'profile-6',
    author: {
      id: 'yasmine',
      name: 'Yasmine Ben Salem',
      handle: 'yasmine.creates',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=85',
      isVerified: true,
      isBusinessMode: true,
    },
    mediaType: 'photo',
    mediaUrls: ['https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=1080&q=85'],
    caption: 'Golden hour kind of day. #نابل #تونس',
    hashtags: ['#نابل', '#تونس'],
    likesCount: 915,
    commentsCount: 17,
    repostsCount: 5,
    viewsCount: 6100,
    isLiked: false,
    isReposted: false,
    isSponsored: false,
  },
]

export const initialHashtagCounts: Record<string, number> = {
  '#تونس': 1420,
  '#سوسة': 890,
  '#مشاريع_تونسية': 720,
  '#صنع_في_تونس': 610,
  '#نابل': 480,
  '#صفاقس': 390,
  '#ModeTunisie': 1280,
  '#TechTN': 940,
  '#Artisanat': 810,
  '#PromoCOD': 560,
}

export const trendingHashtags = ['#ModeTunisie', '#TechTN', '#Artisanat', '#PromoCOD']

export const currentFeedUser = {
  id: 'yasmine',
  name: 'Yasmine Ben Salem',
  handle: 'yasmine.creates',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=85',
  isVerified: true,
  isBusinessMode: true,
}

export function sanitizeUserInput(value: string, maxLength = 2000) {
  return Array.from(value.replace(/<[^>]*>/g, ''))
    .filter((character) => {
      const code = character.charCodeAt(0)
      return !(code <= 8 || code === 11 || code === 12 || (code >= 14 && code <= 31) || code === 127)
    })
    .join('')
    .slice(0, maxLength)
}

