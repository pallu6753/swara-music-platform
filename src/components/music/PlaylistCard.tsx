import { Play, Disc3 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { searchTracks, type Track } from "@/lib/music-api";
import { usePlayer } from "@/lib/player-store";
import type { Playlist } from "@/lib/mock-data";

export function PlaylistCard({ playlist, fluid = false }: { playlist: Playlist; fluid?: boolean }) {
  const playQueue = usePlayer((s) => s.playQueue);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});

  const tracksQuery = useQuery({
    queryKey: ["curated-playlist-art", playlist.searchTerm],
    queryFn: () => searchTracks(playlist.searchTerm, 8),
    staleTime: 10 * 60_000,
  });

  const tracks = useMemo<Track[]>(() => tracksQuery.data ?? [], [tracksQuery.data]);

  const coverUrls = useMemo(() => {
    const unique: string[] = [];
    const seen = new Set<string>();
    for (const t of tracks) {
      const url = t.artworkLarge || t.artwork;
      if (!url || brokenUrls[url] || seen.has(url)) continue;
      seen.add(url);
      unique.push(url);
      if (unique.length === 4) break;
    }
    return unique;
  }, [tracks, brokenUrls]);

  const markBroken = (url: string) => {
    setBrokenUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const handlePlay = () => {
    if (tracks.length > 0) {
      playQueue(tracks, 0);
    }
  };

  const hasCollage = coverUrls.length >= 4;
  const singleCover = coverUrls[0];

  return (
    <button
      type="button"
      onClick={handlePlay}
      className={`group rounded-2xl border border-border bg-card p-3 text-left shadow-xs transition hover:border-primary/30 hover:shadow-md ${
        fluid ? "w-full min-w-0" : "w-[196px] shrink-0"
      }`}
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-border/70 bg-secondary">
        {hasCollage ? (
          <div className="grid h-full w-full grid-cols-2 grid-rows-2 gap-[1px] bg-border/50">
            {coverUrls.map((url, idx) => (
              <img
                key={`${url}-${idx}`}
                src={url}
                alt=""
                loading="lazy"
                onError={() => markBroken(url)}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
              />
            ))}
          </div>
        ) : singleCover ? (
          <img
            src={singleCover}
            alt={playlist.title}
            loading="lazy"
            onError={() => markBroken(singleCover)}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          /* Warm photographic/editorial sleeve fallback (zero AI pill overlays) */
          <div
            className="relative flex h-full w-full flex-col justify-between p-3.5 text-white"
            style={{
              background: `linear-gradient(155deg, oklch(0.54 0.09 ${playlist.hue}) 0%, oklch(0.32 0.08 ${(playlist.hue + 24) % 360}) 100%)`,
            }}
          >
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 25% 20%, rgba(255,255,255,0.16) 0%, transparent 55%, rgba(0,0,0,0.35) 100%)",
              }}
            />
            <div className="relative flex items-center justify-between text-[10px] font-medium uppercase tracking-widest text-white/75">
              <span>{playlist.curator}</span>
              <Disc3 className="h-3.5 w-3.5" />
            </div>
            <div className="relative font-display text-sm font-bold leading-snug text-white">
              {playlist.title}
            </div>
          </div>
        )}

        <span className="absolute bottom-2 right-2 flex h-10 w-10 translate-y-2 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-lg transition group-hover:translate-y-0 group-hover:opacity-100">
          <Play className="ml-0.5 h-4 w-4 fill-current" />
        </span>
      </div>

      <div className="mt-3 line-clamp-1 text-sm font-semibold text-foreground">
        {playlist.title}
      </div>
      <div className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
        {playlist.description}
      </div>
      <div className="mt-2 flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        <span>{playlist.curator}</span>
        <span>{tracks.length > 0 ? `${tracks.length} playable` : `${playlist.tracks} tracks`}</span>
      </div>
    </button>
  );
}
