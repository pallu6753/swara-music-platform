import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { Search as SearchIcon, Mic, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CardRail } from "@/components/music/CardRail";
import { SongCard, ArtistAvatar } from "@/components/music/SongCard";
import { SongRow } from "@/components/music/SongRow";
import { PlaylistCard } from "@/components/music/PlaylistCard";
import { TRENDING_ARTISTS, FEATURED_PLAYLISTS } from "@/lib/mock-data";
import { searchTracks, tracksByGenre } from "@/lib/music-api";

export const Route = createFileRoute("/search")({
  head: () => ({ meta: [{ title: "Search — Swara" }] }),
  component: SearchPage,
});

const GENRES = [
  { label: "Pop", term: "dua lipa" },
  { label: "Hip-Hop", term: "kendrick lamar" },
  { label: "Rock", term: "coldplay" },
  { label: "Electronic", term: "fred again" },
  { label: "R&B", term: "frank ocean" },
  { label: "Indie", term: "prateek kuhad" },
  { label: "Jazz", term: "miles davis" },
  { label: "Classical", term: "ludovico einaudi" },
  { label: "Kannada", term: "kannada melody" },
  { label: "Hindi", term: "arijit singh" },
  { label: "K-Pop", term: "newjeans" },
  { label: "Lofi", term: "lofi chillhop" },
];

const SUGGESTIONS = [
  "Arijit Singh",
  "Raghu Dixit",
  "Prateek Kuhad",
  "A.R. Rahman",
  "Lofi piano",
  "Coldplay",
];

function GenreTile({
  genre,
  onSelect,
}: {
  genre: { label: string; term: string };
  onSelect: (label: string) => void;
}) {
  const [failed, setFailed] = useState(false);
  const coverQuery = useQuery({
    queryKey: ["genre-tile-cover", genre.term],
    queryFn: () => searchTracks(genre.term, 2),
    staleTime: 15 * 60_000,
  });

  const coverUrl = coverQuery.data?.[0]?.artworkLarge || coverQuery.data?.[0]?.artwork || null;

  return (
    <button
      type="button"
      onClick={() => onSelect(genre.label)}
      className="group relative h-28 overflow-hidden rounded-2xl border border-border bg-stone-800 p-4 text-left shadow-xs transition hover:scale-[1.01] hover:shadow-md"
    >
      {coverUrl && !failed ? (
        <img
          src={coverUrl}
          alt={genre.label}
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 bg-stone-800" />
      )}
      {/* Editorial scrim for crisp white label contrast */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20" />
      <div className="relative flex h-full flex-col justify-end">
        <div className="font-display text-lg font-bold text-white">{genre.label}</div>
      </div>
    </button>
  );
}

function SearchPage() {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const searchQ = useQuery({
    queryKey: ["search", debounced],
    queryFn: () => searchTracks(debounced, 24),
    enabled: debounced.length > 0,
  });

  const popular = useQuery({
    queryKey: ["tracks", "popular-editorial"],
    queryFn: () => searchTracks("dua lipa", 16),
    staleTime: 5 * 60_000,
  });

  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] space-y-8 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <div className="space-y-4">
          <h1 className="font-display text-3xl font-bold tracking-tight lg:text-4xl">Search</h1>
          <div className="glass-strong flex items-center gap-3 rounded-2xl border border-border px-4 py-3">
            <SearchIcon className="h-5 w-5 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Songs, artists, albums…"
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground sm:text-base"
            />
            <button
              type="button"
              aria-label="Voice search"
              className="text-muted-foreground hover:text-foreground"
            >
              <Mic className="h-5 w-5" />
            </button>
          </div>
        </div>

        {debounced ? (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold">
              {searchQ.isLoading ? "Searching…" : `Results for "${debounced}"`}
            </h2>
            {searchQ.data && searchQ.data.length > 0 ? (
              <div className="glass-strong rounded-2xl border border-border p-3">
                {searchQ.data.map((_, i) => (
                  <SongRow key={searchQ.data![i].id} tracks={searchQ.data!} index={i} />
                ))}
              </div>
            ) : (
              !searchQ.isLoading && <div className="text-sm text-muted-foreground">No results.</div>
            )}
          </div>
        ) : (
          <>
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-accent" />
                <h2 className="font-display text-lg font-semibold">Trending searches</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((t) => (
                  <button
                    key={t}
                    onClick={() => setQ(t)}
                    className="rounded-full border border-border bg-card px-4 py-2 text-sm shadow-xs transition hover:border-primary/40 hover:bg-secondary"
                  >
                    {t}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="font-display text-xl font-bold">Browse genres</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {GENRES.map((g) => (
                  <GenreTile key={g.label} genre={g} onSelect={(label) => setQ(label)} />
                ))}
              </div>
            </section>

            {popular.data && (
              <CardRail title="Popular right now">
                {popular.data.map((_, i) => (
                  <SongCard key={popular.data![i].id} tracks={popular.data!} index={i} />
                ))}
              </CardRail>
            )}

            <CardRail title="Top artists">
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

            <CardRail title="Featured playlists">
              {FEATURED_PLAYLISTS.map((p) => (
                <PlaylistCard key={p.id} playlist={p} />
              ))}
            </CardRail>
          </>
        )}
      </div>
    </AppShell>
  );
}

// Silence unused import warning while keeping the helper available.
void tracksByGenre;
