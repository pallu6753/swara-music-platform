# Swara — AI-Powered Music Streaming, Learning & Community

> _Where Music Meets Learning, Creativity & Community._

**Live Deployment:** [swara-music-platform-3xek-mfj92dhml-pallu6753s-projects.vercel.app](https://swara-music-platform-3xek-mfj92dhml-pallu6753s-projects.vercel.app)

Swara is a full-stack music ecosystem built with **TanStack Start**, **React 19**, **Tailwind CSS v4**, and **Supabase** in an **Airy Studio** light-mode design system (with a persistent light/dark theme toggle).

---

## Core Modules

- **Music Streaming & Player (`/`, `/search`, `/player`, `/library`):** Persistent global audio playback (`usePlayer`), Bento Home Dashboard, genre & artist discovery, curated mixes with 2×2 track artwork collages, and a glassmorphic bottom mini-player.
- **Synced Multi-Language Lyrics (`/player`):** Timestamped `.lrc` playback highlighting with click-to-seek and AI-generated transliterations/translations across **English**, **Kannada**, **Hindi**, and **Tamil**, cached in `song_lyrics_cache`.
- **AI Music Academy (`/academy`):** Real-time browser microphone pitch detection (`pitch-detector.ts`), smoothed HTML5 Canvas pitch gauge & scrolling trace, interactive **Sargam** (`Sa-Re-Ga-Ma-Pa-Dha-Ni-Sa`) & Western warmups, a warm acoustic synthesizer with toggleable **Tanpura drone** (`audio-synth.ts`), and `academy_progress` tracking.
- **AI Songwriting & Chord Studio (`/create`):** Server-side Gemini songwriter generating singable lyrics, rhyme suggestions, and playable chord progressions (`audio-synth.ts`) tailored to mood, language, and tempo.
- **Real-Time Harmony Rooms (`/community`):** Synchronized group listening using Supabase Realtime **Presence** and **Broadcast** (`PLAY`, `PAUSE`, `SEEK`, `TRACK_CHANGE` with drift correction), democratic upvoted queues (`room_queue_items`), and floating live reactions.
- **Music Reels & Interactive Games (`/reels`, `/games`, `/rewards`):** Community reels (`reels` + `reels-media` storage) and playable **Pitch Sniper** & **Lyric & Track Blitz** mini-games saving scores and XP to `game_scores`.

---

## Tech Stack

| Layer                   | Technology                                                                 |
| ----------------------- | -------------------------------------------------------------------------- |
| **Framework & Routing** | TanStack Start, TanStack Router, Vite, Nitro                               |
| **UI & State**          | React 19, Tailwind CSS v4, Radix UI, Lucide Icons, Zustand, TanStack Query |
| **Audio & Pitch DSP**   | Web Audio API (`audio-synth.ts`, `pitch-detector.ts`)                      |
| **Backend & Realtime**  | Supabase (PostgreSQL, Auth, Row-Level Security, Realtime, Storage)         |
| **AI Services**         | Google Gemini API (server-side TanStack Start server functions)            |
| **Catalog Previews**    | iTunes Search API (`src/lib/music-api.ts`)                                 |

---

## Local Development

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` into `.env` and fill in your values:
   - `VITE_SUPABASE_URL` / `SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` / `SUPABASE_PUBLISHABLE_KEY`
   - Server-only secrets (never prefix with `VITE_`): `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`

3. **Apply Supabase SQL migrations (in order):**
   - `supabase/migrations/20261203000001_swara_light_theme_default.sql`
   - `supabase/migrations/20261204095600_swara_schema_expansion.sql`

4. **Run locally or build:**

   ```bash
   npm run dev
   npx tsc --noEmit
   npm run build
   ```
