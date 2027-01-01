import { Play, Pause, Check } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { searchTracks, type Track } from "@/lib/music-api";
import { usePlayer } from "@/lib/player-store";

export function SongCard({ tracks, index }: { tracks: Track[]; index: number }) {
  const song = tracks[index];
  const playQueue = usePlayer((s) => s.playQueue);
  const toggle = usePlayer((s) => s.toggle);
  const current = usePlayer((s) => s.queue[s.index]?.id);
  const playing = usePlayer((s) => s.playing);
  const isCurrent = current === song.id;

  const onPlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCurrent) toggle();
    else playQueue(tracks, index);
  };

  return (
    <button
      onClick={onPlay}
      className="group w-[180px] shrink-0 rounded-2xl border border-border bg-card p-3 text-left shadow-xs transition hover:border-primary/30 hover:shadow-md"
    >
      <div className="relative">
        <img
          src={song.artworkLarge || song.artwork}
          alt={song.title}
          className="h-[156px] w-[156px] rounded-xl object-cover"
          loading="lazy"
        />
        <span
          className={`absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition ${
            isCurrent && playing
              ? "translate-y-0 opacity-100"
              : "translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100"
          }`}
        >
          {isCurrent && playing ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : (
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          )}
        </span>
      </div>
      <div
        className={`mt-3 line-clamp-1 text-sm font-semibold ${isCurrent ? "text-primary" : "text-foreground"}`}
      >
        {song.title}
      </div>
      <div className="line-clamp-1 text-xs text-muted-foreground">{song.artist}</div>
    </button>
  );
}

export function ContinueCard({ tracks, index }: { tracks: Track[]; index: number }) {
  const song = tracks[index];
  const playQueue = usePlayer((s) => s.playQueue);
  return (
    <button
      onClick={() => playQueue(tracks, index)}
      className="group flex w-full shrink-0 items-center gap-3 overflow-hidden rounded-xl border border-border bg-card p-2 pr-4 text-left shadow-xs transition hover:border-primary/30 hover:shadow-sm"
    >
      <img
        src={song.artwork}
        alt={song.title}
        className="h-14 w-14 shrink-0 rounded-lg object-cover"
        loading="lazy"
      />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-foreground">{song.title}</div>
        <div className="truncate text-xs text-muted-foreground">{song.artist}</div>
      </div>
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 transition group-hover:opacity-100">
        <Play className="ml-0.5 h-4 w-4 fill-current" />
      </div>
    </button>
  );
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function CreatorPortrait({
  name,
  searchTerm,
  avatarUrl,
  size = 44,
  rounded = "rounded-full",
}: {
  name: string;
  searchTerm?: string;
  avatarUrl?: string | null;
  size?: number;
  rounded?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const artistQuery = useQuery({
    queryKey: ["creator-portrait", searchTerm || name],
    queryFn: () => searchTracks(searchTerm || name, 2),
    enabled: !avatarUrl,
    staleTime: 15 * 60_000,
  });

  const resolvedUrl =
    avatarUrl || artistQuery.data?.[0]?.artworkLarge || artistQuery.data?.[0]?.artwork || null;

  return (
    <div
      className={`relative shrink-0 overflow-hidden border border-border bg-secondary ${rounded}`}
      style={{ width: size, height: size }}
    >
      {resolvedUrl && !imgFailed ? (
        <img
          src={resolvedUrl}
          alt={name}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-stone-100 to-stone-200 font-display text-sm font-bold text-stone-700 dark:from-zinc-800 dark:to-zinc-900 dark:text-zinc-200">
          {getInitials(name)}
        </div>
      )}
    </div>
  );
}

export function ArtistAvatar({
  name,
  searchTerm,
  followers,
  verified,
}: {
  hue?: number;
  name: string;
  searchTerm?: string;
  followers: string;
  verified?: boolean;
}) {
  const playQueue = usePlayer((s) => s.playQueue);
  const [imgFailed, setImgFailed] = useState(false);

  const artistQuery = useQuery({
    queryKey: ["artist-avatar-tracks", searchTerm || name],
    queryFn: () => searchTracks(searchTerm || name, 6),
    staleTime: 15 * 60_000,
  });

  const tracks = artistQuery.data ?? [];
  const portraitUrl = tracks[0]?.artworkLarge || tracks[0]?.artwork || null;

  return (
    <button
      type="button"
      onClick={() => {
        if (tracks.length > 0) playQueue(tracks, 0);
      }}
      className="group w-[144px] shrink-0 text-center"
    >
      <div className="relative mx-auto h-[124px] w-[124px]">
        <div className="h-full w-full overflow-hidden rounded-full border border-border bg-secondary shadow-xs transition group-hover:border-primary/40 group-hover:shadow-md">
          {portraitUrl && !imgFailed ? (
            <img
              src={portraitUrl}
              alt={name}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-stone-100 to-stone-200 font-display text-2xl font-bold text-stone-700 dark:from-zinc-800 dark:to-zinc-900 dark:text-zinc-200">
              {getInitials(name)}
            </div>
          )}
        </div>
        {verified && (
          <div
            title="Verified Artist"
            className="absolute bottom-1 right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-card bg-accent text-white shadow-xs"
          >
            <Check className="h-3 w-3 stroke-[3]" />
          </div>
        )}
      </div>
      <div className="mt-3 line-clamp-1 text-sm font-semibold text-foreground">{name}</div>
      <div className="text-xs text-muted-foreground">{followers} followers</div>
    </button>
  );
}
