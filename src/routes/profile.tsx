import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { CreatorPortrait } from "@/components/music/SongCard";
import { useAuth } from "@/hooks/use-auth";
import { USER_PROFILE, REWARDS, TRENDING_ARTISTS } from "@/lib/mock-data";
import { Edit3, Settings, Share2, Trophy, Flame, Music, Sparkles } from "lucide-react";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Profile — Swara" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user, profile } = useAuth();
  const u = USER_PROFILE;
  const displayName = profile?.display_name || user?.email?.split("@")[0] || u.name;
  const handle = profile?.username ? `@${profile.username}` : u.handle;

  return (
    <AppShell>
      <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        {/* Hero */}
        <section className="rounded-3xl border border-border bg-card p-6 shadow-xs sm:p-8">
          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
            <CreatorPortrait
              name={displayName}
              avatarUrl={profile?.avatar_url}
              searchTerm="acoustic studio portrait"
              size={128}
            />
            <div className="flex-1">
              <div className="text-xs font-semibold uppercase tracking-widest text-accent">
                Level {REWARDS.level} • Creator
              </div>
              <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">{displayName}</h1>
              <div className="text-muted-foreground">{handle}</div>
              <p className="mt-2 max-w-xl text-sm">{profile?.bio || u.bio}</p>
              <div className="mt-4 flex gap-6 text-sm">
                <div>
                  <span className="font-bold">{u.followers.toLocaleString()}</span>{" "}
                  <span className="text-muted-foreground">followers</span>
                </div>
                <div>
                  <span className="font-bold">{u.following.toLocaleString()}</span>{" "}
                  <span className="text-muted-foreground">following</span>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Link
                to="/settings"
                className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-xs"
              >
                <Edit3 className="h-4 w-4" /> Edit
              </Link>
              <button
                type="button"
                aria-label="Share profile"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background hover:bg-secondary"
              >
                <Share2 className="h-4 w-4" />
              </button>
              <Link
                to="/settings"
                aria-label="Settings"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background hover:bg-secondary"
              >
                <Settings className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            {
              label: "Minutes listened",
              value: u.stats.minutesListened.toLocaleString(),
              icon: Music,
              tone: "bg-primary/10 text-primary",
            },
            {
              label: "Songs created",
              value: u.stats.songsCreated,
              icon: Sparkles,
              tone: "bg-accent/10 text-accent",
            },
            {
              label: "Playlists",
              value: u.stats.playlists,
              icon: Music,
              tone: "bg-secondary text-foreground",
            },
            {
              label: "Day streak",
              value: REWARDS.streak,
              icon: Flame,
              tone: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
            },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-border bg-card p-4 shadow-xs">
              <div
                className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${s.tone}`}
              >
                <s.icon className="h-4 w-4" />
              </div>
              <div className="text-2xl font-bold">{s.value}</div>
              <div className="text-xs text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Level progress */}
        <div className="rounded-3xl border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
                <Trophy className="h-3 w-3" /> Level {REWARDS.level}
              </div>
              <div className="mt-1 font-display text-2xl font-bold">
                {REWARDS.xp.toLocaleString()} XP
              </div>
            </div>
            <div className="text-right text-sm text-muted-foreground">
              {(REWARDS.nextLevelXp - REWARDS.xp).toLocaleString()} XP to Level {REWARDS.level + 1}
            </div>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-accent"
              style={{ width: `${(REWARDS.xp / REWARDS.nextLevelXp) * 100}%` }}
            />
          </div>
        </div>

        {/* Top artists */}
        <section>
          <h2 className="mb-4 font-display text-xl font-bold">Your top artists this month</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {TRENDING_ARTISTS.map((a) => (
              <div
                key={a.id}
                className="flex flex-col items-center rounded-2xl border border-border bg-card p-4 text-center shadow-xs"
              >
                <CreatorPortrait name={a.name} searchTerm={a.searchTerm} size={96} />
                <div className="mt-3 line-clamp-1 text-sm font-semibold">{a.name}</div>
                <div className="line-clamp-1 text-xs text-muted-foreground">{a.genre}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
