// Mock data for Swara. Replace with real API & Supabase queries in subsequent phases.
// Album art uses gradient placeholders rendered by the CoverArt component.

export type Song = {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: string;
  genre: string;
  plays: string;
  hue: number; // for cover gradient
  aiGenerated?: boolean;
};

export type Artist = {
  id: string;
  name: string;
  followers: string;
  genre: string;
  verified: boolean;
  hue: number;
  searchTerm: string;
};

export type Playlist = {
  id: string;
  title: string;
  description: string;
  tracks: number;
  curator: string;
  hue: number;
  mood?: string;
  searchTerm: string;
};

export const TRENDING_SONGS: Song[] = [
  {
    id: "1",
    title: "Neon Dreams",
    artist: "Aurora Wave",
    album: "Midnight Circuit",
    duration: "3:42",
    genre: "Synthwave",
    plays: "12.4M",
    hue: 280,
  },
  {
    id: "2",
    title: "Quantum Heart",
    artist: "Kira Solace",
    album: "Deep Signals",
    duration: "4:15",
    genre: "Electronic",
    plays: "8.7M",
    hue: 220,
  },
  {
    id: "3",
    title: "Kannada Sunrise",
    artist: "Meera Rao",
    album: "Bengaluru Nights",
    duration: "3:28",
    genre: "Indie",
    plays: "5.2M",
    hue: 30,
    aiGenerated: true,
  },
  {
    id: "4",
    title: "Violet Storm",
    artist: "Kaz Nova",
    album: "Aurora",
    duration: "3:55",
    genre: "Alt Pop",
    plays: "15.1M",
    hue: 300,
  },
  {
    id: "5",
    title: "Silk Machine",
    artist: "Yuki & The Circuits",
    album: "Prism",
    duration: "4:02",
    genre: "Future Funk",
    plays: "6.9M",
    hue: 340,
  },
  {
    id: "6",
    title: "Orbit",
    artist: "Mono Signal",
    album: "Zero G",
    duration: "3:18",
    genre: "Ambient",
    plays: "3.4M",
    hue: 200,
  },
  {
    id: "7",
    title: "Fever Grid",
    artist: "PLSR",
    album: "Grid State",
    duration: "3:36",
    genre: "House",
    plays: "9.8M",
    hue: 260,
  },
  {
    id: "8",
    title: "Glass Sky",
    artist: "Nia Reyes",
    album: "Above",
    duration: "4:22",
    genre: "Dream Pop",
    plays: "4.1M",
    hue: 190,
  },
];

export const CONTINUE_LISTENING: Song[] = [
  {
    id: "c1",
    title: "Late Night Study",
    artist: "Lofi Circuit",
    album: "Focus",
    duration: "2:45",
    genre: "Lo-fi",
    plays: "22M",
    hue: 250,
  },
  {
    id: "c2",
    title: "Rain Interface",
    artist: "Aurora Wave",
    album: "Ambient EP",
    duration: "5:12",
    genre: "Ambient",
    plays: "1.8M",
    hue: 210,
  },
  {
    id: "c3",
    title: "Bengaluru Nights",
    artist: "Meera Rao",
    album: "Same",
    duration: "3:28",
    genre: "Indie",
    plays: "890K",
    hue: 15,
  },
  {
    id: "c4",
    title: "Prism Break",
    artist: "Kaz Nova",
    album: "Aurora",
    duration: "3:44",
    genre: "Alt Pop",
    plays: "11M",
    hue: 320,
  },
];

export const AI_PLAYLISTS: Playlist[] = [
  {
    id: "p1",
    title: "Your Swara Daily Mix",
    description: "Warm acoustic & indie favorites from your listening this week",
    tracks: 42,
    curator: "Swara Editorial",
    hue: 355,
    mood: "Focused",
    searchTerm: "indie acoustic hits",
  },
  {
    id: "p2",
    title: "Deep Focus Studio",
    description: "Instrumental piano & lo-fi for uninterrupted studio work",
    tracks: 28,
    curator: "Studio Sessions",
    hue: 245,
    mood: "Focus",
    searchTerm: "lofi instrumental piano",
  },
  {
    id: "p3",
    title: "Late Night Kannada",
    description: "Melodic Kannada gems & unplugged film favorites",
    tracks: 35,
    curator: "Bengaluru Desk",
    hue: 340,
    mood: "Chill",
    searchTerm: "kannada melody hits",
  },
  {
    id: "p4",
    title: "Acoustic Mornings",
    description: "Gentle guitar, vocals, and sunrise ragas for slow mornings",
    tracks: 18,
    curator: "Swara Radar",
    hue: 195,
    mood: "Discover",
    searchTerm: "acoustic indian indie",
  },
  {
    id: "p5",
    title: "Workout Pulse",
    description: "High-BPM tracks built to keep your pace steady",
    tracks: 24,
    curator: "Energy Desk",
    hue: 15,
    mood: "Energy",
    searchTerm: "workout dance hits",
  },
];

export const FEATURED_PLAYLISTS: Playlist[] = [
  {
    id: "f1",
    title: "Morning Ragas",
    description: "Classical sitar, bansuri, and serene vocal improvisations",
    tracks: 50,
    curator: "Classical Desk",
    hue: 245,
    searchTerm: "indian classical sitar bansuri",
  },
  {
    id: "f2",
    title: "Indie Rising",
    description: "Breakthrough independent bands & singer-songwriters",
    tracks: 40,
    curator: "Swara Editorial",
    hue: 355,
    searchTerm: "indian indie bands",
  },
  {
    id: "f3",
    title: "Global South",
    description: "Sounds from Bengaluru, Lagos, and São Paulo",
    tracks: 60,
    curator: "Global Desk",
    hue: 30,
    searchTerm: "afrobeats latin indie",
  },
  {
    id: "f4",
    title: "Bengaluru Sessions",
    description: "Live unplugged cuts & local studio recordings",
    tracks: 25,
    curator: "Live Sessions",
    hue: 250,
    searchTerm: "raghu dixit thermal and a quarter",
  },
];

export const TRENDING_ARTISTS: Artist[] = [
  {
    id: "a1",
    name: "Arijit Singh",
    followers: "4.8M",
    genre: "Film & Acoustic",
    verified: true,
    hue: 355,
    searchTerm: "Arijit Singh",
  },
  {
    id: "a2",
    name: "Shreya Ghoshal",
    followers: "3.9M",
    genre: "Playback & Classical",
    verified: true,
    hue: 245,
    searchTerm: "Shreya Ghoshal",
  },
  {
    id: "a3",
    name: "Raghu Dixit",
    followers: "890K",
    genre: "Kannada Folk-Rock",
    verified: true,
    hue: 30,
    searchTerm: "Raghu Dixit",
  },
  {
    id: "a4",
    name: "Prateek Kuhad",
    followers: "1.6M",
    genre: "Indie Acoustic",
    verified: true,
    hue: 210,
    searchTerm: "Prateek Kuhad",
  },
  {
    id: "a5",
    name: "A.R. Rahman",
    followers: "5.2M",
    genre: "Soundtrack & Fusion",
    verified: true,
    hue: 260,
    searchTerm: "A.R. Rahman Rockstar",
  },
  {
    id: "a6",
    name: "Anirudh Ravichander",
    followers: "3.4M",
    genre: "Tamil & Pop",
    verified: true,
    hue: 190,
    searchTerm: "Anirudh Ravichander Hukum",
  },
];

export const REELS = [
  {
    id: "r1",
    user: "@aurora.wave",
    track: "Neon Dreams",
    likes: "48.2K",
    comments: "1.2K",
    caption: "Studio session vibes 🎹",
    hue: 280,
  },
  {
    id: "r2",
    user: "@meera.rao",
    track: "Kannada Sunrise",
    likes: "22.1K",
    comments: "890",
    caption: "First AI-assisted verse, what do you think?",
    hue: 30,
  },
  {
    id: "r3",
    user: "@kaz.nova",
    track: "Violet Storm",
    likes: "112K",
    comments: "4.3K",
    caption: "Behind the drop",
    hue: 300,
  },
];

export const AI_UNIVERSE_PROMPTS = [
  "Create a romantic Kannada song with violin and guitar",
  "Generate a sad piano melody at 72 BPM",
  "Make an energetic EDM beat with a tropical drop",
  "Build me an AI band for a lo-fi hip-hop project",
  "Remix Neon Dreams in a jazz style",
  "Design album art for a synthwave concept EP",
];

export const REWARDS = {
  coins: 2840,
  xp: 12450,
  level: 24,
  streak: 47,
  nextLevelXp: 15000,
  achievements: [
    {
      id: "1",
      title: "First Listen",
      description: "Play your first song",
      unlocked: true,
      icon: "🎵",
    },
    {
      id: "2",
      title: "Playlist Curator",
      description: "Create 5 playlists",
      unlocked: true,
      icon: "📀",
    },
    {
      id: "3",
      title: "AI Composer",
      description: "Generate a song with AI",
      unlocked: true,
      icon: "🤖",
    },
    {
      id: "4",
      title: "50-Day Streak",
      description: "Listen 50 days in a row",
      unlocked: false,
      icon: "🔥",
    },
    {
      id: "5",
      title: "Chart Topper",
      description: "Get 10K plays on a track",
      unlocked: false,
      icon: "👑",
    },
    {
      id: "6",
      title: "Band Leader",
      description: "Form your first AI band",
      unlocked: false,
      icon: "🎸",
    },
  ],
};

export const USER_PROFILE = {
  name: "Alex Rivera",
  handle: "@alex.rivera",
  bio: "Music explorer • AI composer • Building in Swara Studio",
  followers: 1284,
  following: 342,
  hue: 245,
  stats: {
    minutesListened: 18420,
    songsCreated: 12,
    playlists: 24,
    topGenre: "Indie & Synth",
  },
};

export type HarmonyRoomPreview = {
  id: string;
  name: string;
  host: string;
  listeners: number;
  nowPlaying: string;
  vibe: string;
  hue: number;
};

export const LIVE_HARMONY_ROOMS: HarmonyRoomPreview[] = [
  {
    id: "room-1",
    name: "Bengaluru Acoustic & Chai",
    host: "Meera Rao",
    listeners: 24,
    nowPlaying: "Kannada Sunrise • Meera Rao",
    vibe: "Indie / Kannada",
    hue: 355,
  },
  {
    id: "room-2",
    name: "Late Night Lo-Fi Study",
    host: "Lofi Circuit",
    listeners: 41,
    nowPlaying: "Rain Interface • Aurora Wave",
    vibe: "Focus / Chill",
    hue: 245,
  },
  {
    id: "room-3",
    name: "Carnatic Meets Synth",
    host: "Aarav Menon",
    listeners: 15,
    nowPlaying: "Hamsadhwani Pulse • Aarav",
    vibe: "Fusion / Live",
    hue: 30,
  },
];

export const VOCAL_LESSON_PREVIEW = {
  title: "Sargam Pitch Precision",
  subtitle: "Sa-Re-Ga-Ma Warmup • Module 3 of 8",
  progressPct: 68,
  pitchAccuracyPct: 91,
  streakDays: 7,
};

export const INDIAN_MIX_TABS = [
  { key: "kannada", label: "Kannada", term: "kannada hits" },
  { key: "hindi", label: "Hindi", term: "hindi bollywood hits" },
  { key: "tamil", label: "Tamil", term: "tamil hits" },
  { key: "telugu", label: "Telugu", term: "telugu hits" },
  { key: "malayalam", label: "Malayalam", term: "malayalam hits" },
  { key: "global", label: "Global", term: "top hits 2025" },
] as const;
