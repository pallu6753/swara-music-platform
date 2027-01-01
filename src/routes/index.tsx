import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import { UniversePrompt } from "@/components/ai/UniversePrompt";
import { CardRail } from "@/components/music/CardRail";
import { SongCard, ContinueCard, ArtistAvatar } from "@/components/music/SongCard";
import { PlaylistCard } from "@/components/music/PlaylistCard";
import {
  AI_PLAYLISTS,
  FEATURED_PLAYLISTS,
  INDIAN_MIX_TABS,
  TRENDING_ARTISTS,
} from "@/lib/mock-data";
import { HOME_SECTIONS, searchTracks, type Track } from "@/lib/music-api";
import { usePlayer } from "@/lib/player-store";
import { useAuth } from "@/hooks/use-auth";
import { listActiveHarmonyRooms, subscribeToActiveRooms } from "@/lib/services/harmony-rooms";
import { ACADEMY_COURSES, listAcademyProgress } from "@/lib/services/academy";
import {
  Flame,
  Sparkles,
  Radio,
  GraduationCap,
  Play,
  ArrowUpRight,
  Users,
  Mic2,
} from "lucide-react";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function useGreeting() {
  const [g, setG] = useState("Welcome");
  useEffect(() => {
    const h = new Date().getHours();
    setG(h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
  }, []);
  return g;
}

function HomePage() {
  const greeting = useGreeting();
  const { profile, user } = useAuth();
  const queryClient = useQueryClient();
  const playQueue = usePlayer((s) => s.playQueue);
  const [mixKey, setMixKey] = useState<(typeof INDIAN_MIX_TABS)[number]["key"]>("kannada");

  const activeMix = INDIAN_MIX_TABS.find((m) => m.key === mixKey) ?? INDIAN_MIX_TABS[0];

  const mixQuery = useQuery({
    queryKey: ["swara-mix", activeMix.key],
    queryFn: () => searchTracks(activeMix.term, 12),
    staleTime: 5 * 60_000,
  });

  const roomsQuery = useQuery({
    queryKey: ["harmony-rooms", "active-preview"],
    queryFn: () => listActiveHarmonyRooms(3),
    retry: false,
    staleTime: 30_000,
  });

  const academyQuery = useQuery({
    queryKey: ["academy-progress", user?.id],
    queryFn: () => listAcademyProgress(user!.id),
    enabled: Boolean(user?.id),
    retry: false,
    staleTime: 60_000,
  });

  useEffect(() => {
    return subscribeToActiveRooms(() => {
      void queryClient.invalidateQueries({ queryKey: ["harmony-rooms"] });
    });
  }, [queryClient]);

  const results = useQueries({
    queries: HOME_SECTIONS.map((s) => ({
      queryKey: ["tracks", s.term],
      queryFn: () => searchTracks(s.term, 16),
      staleTime: 5 * 60_000,
    })),
  });

  const trending: Track[] = results[0].data ?? [];
  const continueTracks: Track[] = trending.slice(0, 4);
  const mixTracks: Track[] = mixQuery.data ?? [];
  const displayName = profile?.display_name || user?.email?.split("@")[0] || "Studio Artist";

  const latestProgress = academyQuery.data?.[0];
  const matchedCourse = ACADEMY_COURSES.find((c) => c.courseSlug === latestProgress?.course_slug);
  const lessonTitle = matchedCourse?.title ?? "Vocal Technique & Sargam";
  const lessonSubtitle = latestProgress
    ? `${latestProgress.practice_sessions} practice sessions · ${latestProgress.status.replace("_", " ")}`
    : user
      ? "Begin your first AI-guided vocal warmup"
      : "Sign in to save lesson progress & pitch accuracy";
  const lessonProgressPct = Number(latestProgress?.progress_pct ?? 0);
  const lessonPitchPct = latestProgress?.pitch_accuracy_pct ?? null;
  const streakDays = latestProgress?.streak_days ?? 0;
  const liveRooms = roomsQuery.data ?? [];

  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] space-y-10 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        {/* Bento Grid Dashboard */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* a) Hero "Welcome back to Swara" quick-launch card */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-xs sm:p-8 lg:col-span-7">
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 left-1/3 h-52 w-52 rounded-full bg-accent/10 blur-3xl" />

            <div className="relative space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-accent" />
                  <span suppressHydrationWarning>{`${greeting},`}</span>
                  <span className="font-semibold text-foreground">{displayName}</span>
                </span>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  <Flame className="h-3.5 w-3.5" />
                  {streakDays > 0 ? `${streakDays}-day studio streak` : "Ready to practice"}
                </div>
              </div>

              <div>
                <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                  Welcome back to <span className="text-aurora">Swara</span>
                </h1>
                <p className="mt-1.5 max-w-xl text-sm text-muted-foreground sm:text-base">
                  Where Music Meets Learning, Creativity & Community. Stream tracks, sharpen your
                  pitch, or jam live in sync.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/community"
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-95"
                >
                  <Radio className="h-4 w-4" />
                  Start a Harmony Room
                </Link>
                <Link
                  to="/create"
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-5 py-2.5 text-sm font-semibold text-foreground transition hover:border-accent/40 hover:text-accent"
                >
                  <Sparkles className="h-4 w-4 text-accent" />
                  Open AI Studio
                </Link>
              </div>
            </div>

            <div className="relative mt-6">
              <UniversePrompt compact />
            </div>
          </div>

          {/* Right Bento Stack: Vocal Lesson + Live Harmony Rooms */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            {/* b) "Continue Vocal Lesson" progress card */}
            <Link
              to="/academy"
              className="group relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-xs transition hover:border-accent/40 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent/10 text-accent">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-accent">
                      Continue Vocal Lesson
                    </div>
                    <h2 className="mt-0.5 font-display text-lg font-bold text-foreground">
                      {lessonTitle}
                    </h2>
                  </div>
                </div>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition group-hover:border-accent/40 group-hover:text-accent">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>

              <p className="mt-2 text-xs text-muted-foreground">{lessonSubtitle}</p>

              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <Mic2 className="h-3.5 w-3.5 text-accent" />
                    {lessonPitchPct !== null
                      ? `${lessonPitchPct}% pitch accuracy`
                      : "AI Pitch Coach ready"}
                  </span>
                  <span className="font-mono font-semibold text-accent">{lessonProgressPct}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-accent transition-all"
                    style={{ width: `${lessonProgressPct}%` }}
                  />
                </div>
              </div>
            </Link>

            {/* c) "Live Harmony Rooms" preview strip */}
            <div className="flex-1 rounded-3xl border border-border bg-card p-5 shadow-xs">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
                  </span>
                  <h2 className="font-display text-base font-bold text-foreground">
                    Live Harmony Rooms
                  </h2>
                </div>
                <Link
                  to="/community"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Open lobby
                </Link>
              </div>

              {roomsQuery.isLoading ? (
                <div className="space-y-2.5">
                  {Array.from({ length: 2 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-14 animate-pulse rounded-2xl border border-border bg-secondary/50"
                    />
                  ))}
                </div>
              ) : liveRooms.length > 0 ? (
                <div className="space-y-2.5">
                  {liveRooms.map((room) => {
                    const track = room.current_track_json as Track | null;
                    return (
                      <Link
                        key={room.id}
                        to="/community"
                        className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background/70 px-3.5 py-2.5 transition hover:border-primary/30 hover:bg-secondary/60"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold text-foreground">
                              {room.name}
                            </span>
                            {room.vibe && (
                              <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                {room.vibe}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 truncate text-xs text-muted-foreground">
                            {track ? `${track.title} · ` : ""}Hosted by {room.hostName}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                          <Users className="h-3 w-3" />
                          {room.current_listeners}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-border bg-background/60 p-4 text-center">
                  <p className="text-xs text-muted-foreground">
                    {roomsQuery.isError
                      ? "Apply the Phase 2 Supabase migration to enable live Harmony Rooms."
                      : "No active Harmony Rooms right now."}
                  </p>
                  <Link
                    to="/community"
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                  >
                    <Radio className="h-3.5 w-3.5" /> Start the first room
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* d) Trending Tracks & Indian Mixes */}
        <section className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Trending Tracks & Indian Mixes
              </h2>
              <p className="text-sm text-muted-foreground">
                Instant regional & global streams powered by Swara Audio Engine
              </p>
            </div>
            {mixTracks.length > 0 && (
              <button
                type="button"
                onClick={() => playQueue(mixTracks, 0)}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-xs transition hover:opacity-95"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Play {activeMix.label} Mix
              </button>
            )}
          </div>

          <div className="scrollbar-hidden flex gap-2 overflow-x-auto pb-1">
            {INDIAN_MIX_TABS.map((tab) => {
              const active = tab.key === mixKey;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setMixKey(tab.key)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-foreground text-background"
                      : "border border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {mixQuery.isLoading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-52 animate-pulse rounded-2xl border border-border bg-secondary/60"
                />
              ))}
            </div>
          ) : (
            <div className="scrollbar-hidden flex gap-4 overflow-x-auto pb-2">
              {mixTracks.map((_, i) => (
                <SongCard key={mixTracks[i].id} tracks={mixTracks} index={i} />
              ))}
            </div>
          )}
        </section>

        {/* Jump back in */}
        {continueTracks.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold tracking-tight">Jump back in</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {continueTracks.map((_, i) => (
                <ContinueCard key={continueTracks[i].id} tracks={continueTracks} index={i} />
              ))}
            </div>
          </section>
        )}

        <CardRail
          title="Curated Mixes"
          subtitle="Handpicked sessions & regional blends for your rotation"
          seeAllHref="/library"
        >
          {AI_PLAYLISTS.map((p) => (
            <PlaylistCard key={p.id} playlist={p} />
          ))}
        </CardRail>

        {HOME_SECTIONS.map((section, si) => {
          const tracks = results[si].data ?? [];
          if (!tracks.length) {
            return (
              <div
                key={section.key}
                className="h-40 animate-pulse rounded-2xl border border-border bg-card"
              />
            );
          }
          return (
            <CardRail key={section.key} title={section.title} subtitle={section.subtitle}>
              {tracks.map((_, i) => (
                <SongCard key={tracks[i].id} tracks={tracks} index={i} />
              ))}
            </CardRail>
          );
        })}

        <CardRail title="Editor's picks">
          {FEATURED_PLAYLISTS.map((p) => (
            <PlaylistCard key={p.id} playlist={p} />
          ))}
        </CardRail>

        <CardRail title="Artists you'll love">
          {TRENDING_ARTISTS.map((a) => (
            <ArtistAvatar
              key={a.id}
              name={a.name}
              searchTerm={a.searchTerm}
              followers={a.followers}
              verified={a.verified}
            />
          ))}
        </CardRail>

        <section className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-xs sm:p-10">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />
          <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-accent/20 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
                <Sparkles className="h-3 w-3" /> Swara AI Songwriting Studio
              </div>
              <h3 className="mt-3 font-display text-2xl font-bold sm:text-3xl">
                Compose lyrics, chord progressions, and melodies in seconds
              </h3>
              <p className="mt-2 max-w-xl text-sm text-muted-foreground">
                Pair Swara AI songwriting with live vocal pitch coaching and group Harmony Rooms.
              </p>
            </div>
            <Link
              to="/create"
              className="inline-flex items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground shadow-sm transition hover:opacity-95"
            >
              Open Studio
            </Link>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
