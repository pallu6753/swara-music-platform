# 🎵 SWARA — AI-Powered Music Streaming, Learning & Community Platform

<div align="center">

### Music. Creativity. Connection.

**Where Music Meets Learning, Creativity & Community.**

An integrated music ecosystem designed to bring streaming, vocal learning, AI-powered creativity, and real-time collaboration together.

[🌐 Live Application](https://swara-music-platform-3xek-mfj92dhml-pallu6753s-projects.vercel.app/) · [💻 GitHub Repository](YOUR_GITHUB_REPOSITORY_URL)

**LISTEN • LEARN • CREATE • CONNECT**

</div>

---

## 📌 Table of Contents

1. [Overview](#-overview)
2. [Project Highlights](#-project-highlights)
3. [Core Features](#-core-features)
4. [Application Screenshots](#-application-screenshots)
5. [Technology Stack](#-technology-stack)
6. [System Architecture](#-system-architecture)
7. [Project Structure](#-project-structure)
8. [Database & Backend](#-database--backend)
9. [API Integrations](#-api-integrations)
10. [Installation & Setup](#-installation--setup)
11. [Environment Configuration](#-environment-configuration)
12. [Testing & Quality Assurance](#-testing--quality-assurance)
13. [Security](#-security)
14. [Deployment](#-deployment)
15. [Development Roadmap](#-development-roadmap)
16. [Known Limitations](#-known-limitations)
17. [Contributing](#-contributing)
18. [License](#-license)
19. [Acknowledgements](#-acknowledgements)

---

## 🌟 Overview

**Swara** is a full-stack, AI-powered music platform that combines music streaming, vocal education, intelligent songwriting, and collaborative music experiences into one unified application.

Unlike conventional music applications that focus primarily on streaming, Swara explores the broader musical experience by enabling users to discover music, practice vocal techniques, generate original lyrics, experiment with musical chords, participate in synchronized listening sessions, and engage with interactive music-based activities.

Built using modern full-stack web technologies, Swara integrates browser-based audio processing, AI services, cloud infrastructure, and real-time communication to deliver an interactive musical environment.

### Our Vision

To create a connected musical ecosystem where technology supports creativity, learning makes music accessible, and community brings people together.

### Design Philosophy

Swara follows an **Airy Studio** design approach, featuring:

- Clean and spacious layouts.
- Soft surfaces and rounded components.
- Coral-pink and purple accent colours.
- Responsive application interfaces.
- Persistent light and dark theme support.
- Intuitive navigation and interactive experiences.

---

## ✨ Project Highlights

| Highlight | Description |
|---|---|
| Music Ecosystem | Streaming, discovery, learning, creation and community |
| AI Integration | AI-assisted songwriting and lyric generation |
| Vocal Intelligence | Browser-based pitch detection and visualization |
| Music Collaboration | Real-time synchronized Harmony Rooms |
| Multilingual Experience | Lyrics, translations and transliterations |
| Gamification | Interactive music challenges and XP tracking |
| Modern Architecture | Full-stack React application with Supabase backend |
| Dual Themes | Light and dark interface experiences |

---

## 🎼 Core Features

### 01. Music Streaming & Discovery

An interactive music discovery and listening experience.

**Features:**

- Music search and discovery.
- Regional and global music collections.
- Curated playlists and genre exploration.
- Trending tracks and Indian music mixes.
- Dedicated music player.
- Persistent global playback using Zustand and `usePlayer`.
- Glassmorphic floating mini-player.
- Centralized playback state management.
- Interactive music artwork and collection displays.

**Application Routes:**

`/` · `/search` · `/player` · `/library`

### 02. AI Music Academy

An interactive vocal-learning environment that helps users practice musical notes and understand pitch accuracy.

**Features:**

- Real-time browser microphone pitch detection.
- Interactive pitch gauge.
- Scrolling pitch visualization using HTML5 Canvas.
- Sargam practice: Sa, Re, Ga, Ma, Pa, Dha, Ni, Sa.
- Western musical note warmups.
- Synthesized practice tones.
- Toggleable Tanpura drone.
- Vocal-learning progress tracking.
- Academy progress persistence.

**Technical Components:**

- `pitch-detector.ts`
- `audio-synth.ts`
- Web Audio API
- HTML5 Canvas

**Application Route:** `/academy`

### 03. AI Songwriting & Chord Studio

An AI-assisted music creation workspace powered by Google Gemini.

**Features:**

- AI-assisted original lyric generation.
- Mood-based songwriting.
- Multilingual lyric generation.
- Tempo-based creative suggestions.
- Rhyme suggestions.
- Chord progression generation.
- Playable musical chords.
- Interactive audio synthesis.

**Technical Components:**

- Google Gemini API.
- TanStack Start server functions.
- Web Audio API.
- `audio-synth.ts`

**Application Route:** `/create`

### 04. Real-Time Harmony Rooms

A collaborative listening experience designed to connect users through synchronized music playback.

**Features:**

- Shared listening sessions.
- Real-time room presence.
- Synchronized playback events.
- Play, pause, seek and track-change synchronization.
- Playback drift correction.
- Shared music queues.
- Community-driven queue upvoting.
- Floating live reactions.

**Technical Implementation:**

Supabase Realtime uses Presence and Broadcast to coordinate room participants and playback events.

Supported events:

- `PLAY`
- `PAUSE`
- `SEEK`
- `TRACK_CHANGE`

**Application Route:** `/community`

### 05. Music Reels & Community

A music-oriented content-sharing environment.

**Features:**

- Community music reels.
- Media upload integration.
- Supabase Storage integration.
- Reels media management.
- Music content discovery.
- Interactive community experiences.

**Backend Resources:**

- `reels`
- `reels-media` storage

**Application Route:** `/reels`

### 06. Interactive Music Games & Rewards

A gamified music-learning experience designed to make musical practice engaging.

**Available Games:**

**Pitch Sniper**
- Interactive pitch recognition challenge.
- Pitch-oriented gameplay.

**Lyric & Track Blitz**
- Music and lyric identification challenge.
- Interactive track-related gameplay.

**Additional Features:**

- Game score tracking.
- XP recording.
- Reward progression.
- Persistent game records.

**Backend Resource:** `game_scores`

**Application Routes:** `/games` · `/rewards`

### 07. Multilingual Lyrics & Synchronization

An enhanced lyric experience integrated with music playback.

**Features:**

- Timestamp-based `.lrc` lyric synchronization.
- Active lyric highlighting.
- Click-to-seek functionality.
- AI-assisted lyric translations.
- Transliteration support.
- Cached lyric results.

**Supported Languages:**

- English
- Kannada
- Hindi
- Tamil

**Backend Resource:** `song_lyrics_cache`

**Application Route:** `/player`

---

## 🖼️ Application Screenshots

Swara provides both light and dark visual experiences.

### Home Dashboard

| Airy Studio — Light | Midnight Studio — Dark |
|---|---|
| ![Swara Light Dashboard](screenshots/home-light.png) | ![Swara Dark Dashboard](screenshots/home-dark.png) |

### Music Experience

| Music Player | Music Discovery |
|---|---|
| ![Music Player](screenshots/music-player.png) | ![Music Search](screenshots/music-search.png) |

### Creativity & Learning

| AI Studio | Music Academy |
|---|---|
| ![AI Studio](screenshots/ai-studio.png) | ![Music Academy](screenshots/academy.png) |

### Community & Engagement

| Harmony Rooms | Reels & Games |
|---|---|
| ![Harmony Rooms](screenshots/harmony-rooms.png) | ![Community and Games](screenshots/community-games.png) |

*Replace these example image paths with actual screenshots committed to your repository.*

---

## 🛠️ Technology Stack

Swara uses a modern full-stack development ecosystem.

| Layer | Technologies |
|---|---|
| Frontend | React 19 |
| Full-Stack Framework | TanStack Start |
| Routing | TanStack Router |
| Build Tool | Vite |
| Server Runtime | Nitro |
| Styling | Tailwind CSS v4 |
| UI Components | Radix UI |
| Icons | Lucide React |
| State Management | Zustand |
| Data Fetching | TanStack Query |
| Backend | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| Security | Row-Level Security |
| Real-Time Communication | Supabase Realtime |
| File Storage | Supabase Storage |
| AI Services | Google Gemini API |
| Audio Processing | Web Audio API |
| Visualizations | HTML5 Canvas |
| Music Catalog | iTunes Search API |
| Deployment | Vercel |

---

## 🏗️ System Architecture

Swara follows a full-stack architecture that connects user-facing interfaces with server-side processing, cloud services, audio technologies, and real-time backend infrastructure.

```text
                         SWARA
                           |
                  FRONTEND APPLICATION
                           |
                  React 19 + TanStack
                           |
          +----------------+----------------+
          |                |                |
       Streaming        AI Studio        Academy
          |                |                |
      Music Player     Gemini API      Pitch Detection
      Search           Server Functions Audio Synthesis
      Library                           Canvas
          |
          +----------------+----------------+
                           |
                    BACKEND SERVICES
                           |
                       SUPABASE
                           |
          +----------------+----------------+
          |                |                |
      PostgreSQL       Realtime          Storage
          |                |                |
       Database       Harmony Rooms     Reels Media
          |
     Supabase Auth
     Row-Level Security
```

### Architectural Components

**Frontend Layer**
- React-based interactive interfaces.
- TanStack routing and application framework.
- Zustand-based player state.
- Tailwind-based design system.

**Application Layer**
- Server-side AI operations.
- Music playback management.
- Pitch detection and synthesis.
- Feature-specific application logic.

**Backend Layer**
- Supabase PostgreSQL.
- Authentication.
- Realtime Presence and Broadcast.
- Media storage.
- Database access policies.

---

## 📁 Project Structure

The following is a logical overview of the application's modules. Update the example paths to match the actual repository before publishing.

```text
swara/
│
├── public/
│   └── assets/
│
├── src/
│   ├── components/
│   │   ├── ui/
│   │   ├── player/
│   │   └── shared/
│   │
│   ├── routes/
│   │   ├── index.tsx
│   │   ├── search.tsx
│   │   ├── player.tsx
│   │   ├── library.tsx
│   │   ├── academy.tsx
│   │   ├── create.tsx
│   │   ├── community.tsx
│   │   ├── reels.tsx
│   │   ├── games.tsx
│   │   └── rewards.tsx
│   │
│   ├── lib/
│   │   ├── music-api.ts
│   │   ├── audio-synth.ts
│   │   └── pitch-detector.ts
│   │
│   └── ...
│
├── supabase/
│   └── migrations/
│
├── .env.example
├── package.json
├── vite.config.ts
└── README.md
```

---

## 🗄️ Database & Backend

Supabase provides the cloud backend infrastructure for Swara.

### Backend Capabilities

- PostgreSQL data management.
- User authentication.
- Row-Level Security policies.
- Realtime Presence.
- Realtime Broadcast.
- Cloud media storage.
- Learning progress persistence.
- Music community data management.

### Important Database Resources

| Resource | Purpose |
|---|---|
| `song_lyrics_cache` | Cached lyrics and translation data |
| `academy_progress` | Vocal-learning progress |
| `room_queue_items` | Harmony Room shared queues |
| `game_scores` | Game scores and XP |
| `reels` | Community reels data |
| `reels-media` | Reels media storage |

### Database Migrations

The project currently documents the following migrations:

```text
supabase/migrations/
│
├── 20261203000001_swara_light_theme_default.sql
│
└── 20261204095600_swara_schema_expansion.sql
```

Apply migrations in the documented order and verify the required production schema before using backend-dependent modules.

---

## 🔌 API Integrations

| Integration | Purpose |
|---|---|
| Google Gemini API | AI-assisted songwriting and lyric generation |
| iTunes Search API | Music catalog discovery and previews |
| Supabase API | Database, authentication and storage |
| Supabase Realtime | Synchronized music sessions |
| Web Audio API | Audio synthesis and playback-related processing |
| Browser Microphone API | Vocal input and pitch detection |

### Integration Notes

- Gemini requests are handled through server-side TanStack Start functions.
- iTunes Search API is used for music catalog discovery.
- Supabase manages backend data and real-time communication.
- Browser audio capabilities support pitch analysis and synthesized practice sounds.

Third-party music availability, playback rights, API quotas, and preview restrictions depend on the respective providers.

---

## 🚀 Installation & Setup

### Prerequisites

Before starting, ensure that you have:

- Node.js compatible with the project dependencies.
- npm.
- Git.
- A Supabase account and project.
- A Google Gemini API key.

### Step 1 — Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd swara
```

### Step 2 — Install Dependencies

```bash
npm install
```

### Step 3 — Configure Environment Variables

Create a `.env` file in the root directory.

Refer to the Environment Configuration section below.

### Step 4 — Configure Supabase

- Create your Supabase project.
- Configure the required environment variables.
- Apply the SQL migrations in order.
- Verify database tables and RLS policies.
- Configure the required storage resources.

### Step 5 — Start the Development Server

```bash
npm run dev
```

### Step 6 — Run Type Checking

```bash
npx tsc --noEmit
```

### Step 7 — Build the Application

```bash
npm run build
```

---

## ⚙️ Environment Configuration

Use `.env.example` as a reference for local configuration.

```env
# Supabase Configuration
VITE_SUPABASE_URL=
SUPABASE_URL=

VITE_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_PUBLISHABLE_KEY=

# Server-only credentials
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
```

### Environment Variable Security

| Variable | Exposure |
|---|---|
| `VITE_SUPABASE_URL` | Client-accessible |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Client-accessible |
| `SUPABASE_URL` | Server configuration |
| `SUPABASE_PUBLISHABLE_KEY` | Server configuration |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only |
| `GEMINI_API_KEY` | Server only |

**Important:** Never expose service-role credentials or private API keys through frontend code. Never commit `.env` files containing secrets.

---

## 🧪 Testing & Quality Assurance

Quality assurance should cover the main user experiences and backend integrations.

### Recommended Verification Areas

| Area | Verification |
|---|---|
| Application Build | Production build succeeds |
| TypeScript | Type checking |
| Navigation | Application routes |
| Audio Player | Playback and persistent state |
| Lyrics | Synchronization and seeking |
| Academy | Microphone access and pitch visualization |
| AI Studio | Server-side AI requests |
| Harmony Rooms | Presence and playback synchronization |
| Games | Gameplay and score persistence |
| Authentication | Login and protected data access |
| Storage | Media upload and retrieval |
| Themes | Light and dark mode rendering |

Only mark individual tests as passed after actually executing them.

---

## 🔐 Security

Swara incorporates backend security practices through its Supabase infrastructure.

### Security Considerations

- Server-side management of sensitive API credentials.
- Supabase Row-Level Security.
- Environment-based configuration.
- Controlled access to protected database resources.
- Separation of public and private configuration.
- Secure handling of authentication and user data.

### Best Practices

- Never expose service-role keys.
- Never commit private credentials.
- Validate user-generated content.
- Review database access policies.
- Configure appropriate storage permissions.
- Protect server-side AI endpoints against unauthorized use.

---

## 🌐 Deployment

Swara is deployed using Vercel.

### Live Application

**[Launch Swara Music Platform](https://swara-music-platform-3xek-mfj92dhml-pallu6753s-projects.vercel.app/)**

### Deployment Checklist

1. Connect the GitHub repository to Vercel.
2. Configure the required production environment variables.
3. Verify the production Supabase project.
4. Apply required database migrations.
5. Verify server-side API integrations.
6. Run production build checks.
7. Test application navigation and critical user flows.
8. Verify the deployed application.

---

## 🛣️ Development Roadmap

Swara is designed as an evolving music ecosystem.

| Area | Development Focus |
|---|---|
| Music Streaming | Playback reliability and discovery improvements |
| Music Academy | Enhanced pitch feedback and learning experiences |
| AI Studio | Improved songwriting and creative workflows |
| Harmony Rooms | Database integration and synchronized collaboration |
| Reels | Community content and media improvements |
| Games | Expanded music challenges and reward experiences |
| Multilingual Experience | Improved lyrics and language support |
| Platform Quality | Performance, responsiveness and accessibility |

*Roadmap items represent development directions, not confirmed delivery dates or completed features.*

---

## ⚠️ Known Limitations

- Microphone-based pitch detection requires browser microphone permissions.
- AI features depend on API availability and configured credentials.
- Music previews and catalog availability depend on third-party providers.
- Real-time Harmony Rooms depend on the correct Supabase schema and Realtime configuration.
- Multilingual AI results may require further correction or review.
- Production functionality depends on correctly configured backend services.

Update this section as limitations are resolved.

---

## 🤝 Contributing

Contributions, suggestions, and improvements are welcome.

### Contribution Guidelines

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Test the relevant functionality.
5. Commit your changes with a meaningful message.
6. Submit a pull request describing your contribution.

Example:

```bash
git checkout -b feature/your-feature
git add .
git commit -m "Add: your feature description"
git push origin feature/your-feature
```

---

## 📄 License

A license has not yet been specified.

Choose and add an appropriate license file before publishing the repository. Until then, do not imply that the project is open-source or that unrestricted reuse is permitted.

---

## 🙌 Acknowledgements

Swara is built using modern web development technologies and services, including:

- React
- TanStack
- Tailwind CSS
- Supabase
- Google Gemini
- Vercel
- iTunes Search API
- Web Audio API
- Radix UI
- Lucide

Acknowledgements and third-party attributions should follow the respective provider terms.

---

<div align="center">

# 🎶 SWARA

### More than music. A world of musical possibilities.

**LISTEN. LEARN. CREATE. CONNECT.**

*Where every note opens a new possibility.*

</div>
