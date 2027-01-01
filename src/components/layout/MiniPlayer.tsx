import {
  Heart,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Maximize2,
  Shuffle,
  Repeat,
  Repeat1,
  Radio,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { usePlayer } from "@/lib/player-store";

export function MiniPlayer() {
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.index);
  const playing = usePlayer((s) => s.playing);
  const toggle = usePlayer((s) => s.toggle);
  const next = usePlayer((s) => s.next);
  const prev = usePlayer((s) => s.prev);
  const seek = usePlayer((s) => s.seek);
  const currentTime = usePlayer((s) => s.currentTime);
  const duration = usePlayer((s) => s.duration);
  const song = queue[index];
  const liked = usePlayer((s) => (song ? s.likedIds.includes(song.id) : false));
  const toggleLike = usePlayer((s) => s.toggleLike);
  const shuffle = usePlayer((s) => s.shuffle);
  const repeat = usePlayer((s) => s.repeat);
  const muted = usePlayer((s) => s.muted);
  const toggleShuffle = usePlayer((s) => s.toggleShuffle);
  const cycleRepeat = usePlayer((s) => s.cycleRepeat);
  const toggleMute = usePlayer((s) => s.toggleMute);

  const barRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !song) return null;

  const fmt = (t: number) => {
    if (!isFinite(t)) return "0:00";
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };
  const pct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  const onScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!barRef.current || !duration) return;
    const rect = barRef.current.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seek(p * duration);
  };

  const RepeatIcon = repeat === "one" ? Repeat1 : Repeat;

  return (
    <div className="fixed bottom-16 left-0 right-0 z-40 lg:bottom-0">
      <div className="border-t border-[#EAEAEA] bg-white/85 backdrop-blur-md shadow-[0_-6px_28px_rgba(24,24,27,0.06)] dark:border-white/10 dark:bg-zinc-900/85">
        {/* Scrubbable top hairline progress on mobile */}
        <div
          onClick={onScrub}
          role="slider"
          aria-label="Playback progress"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration || 0)}
          aria-valuenow={Math.round(currentTime)}
          className="relative h-1 w-full cursor-pointer bg-secondary lg:hidden"
        >
          <div className="h-full bg-primary transition-[width]" style={{ width: `${pct}%` }} />
        </div>

        <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-3 py-2.5 sm:px-5 lg:gap-5 lg:py-3">
          {/* Track identity */}
          <Link to="/player" className="flex min-w-0 flex-1 items-center gap-3 lg:max-w-[300px]">
            <img
              src={song.artwork}
              alt={song.title}
              className="h-11 w-11 shrink-0 rounded-xl border border-border object-cover shadow-xs"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-foreground">{song.title}</div>
              <div className="truncate text-xs text-muted-foreground">{song.artist}</div>
            </div>
          </Link>

          {/* Transport controls */}
          <div className="flex items-center gap-1 lg:gap-1.5">
            <button
              type="button"
              onClick={() => toggleLike(song)}
              aria-label={liked ? "Unlike" : "Like"}
              className="hidden h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground sm:flex"
            >
              <Heart className={`h-4 w-4 ${liked ? "fill-primary text-primary" : ""}`} />
            </button>
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Shuffle"
              className={`hidden h-9 w-9 items-center justify-center rounded-full transition lg:flex ${
                shuffle
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <Shuffle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous"
              className="hidden h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground lg:flex"
            >
              <SkipBack className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Pause" : "Play"}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition hover:scale-105"
            >
              {playing ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next"
              className="hidden h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground lg:flex"
            >
              <SkipForward className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={cycleRepeat}
              aria-label={`Repeat: ${repeat}`}
              className={`hidden h-9 w-9 items-center justify-center rounded-full transition lg:flex ${
                repeat !== "off"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <RepeatIcon className="h-4 w-4" />
            </button>
          </div>

          {/* Desktop scrubbable progress */}
          <div className="hidden flex-1 items-center gap-3 lg:flex">
            <span className="w-10 text-right font-mono text-xs text-muted-foreground">
              {fmt(currentTime)}
            </span>
            <div
              ref={barRef}
              onClick={onScrub}
              role="slider"
              aria-label="Seek track"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration || 0)}
              aria-valuenow={Math.round(currentTime)}
              className="group relative h-1.5 flex-1 cursor-pointer rounded-full bg-secondary"
            >
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-primary"
                style={{ width: `${pct}%` }}
              />
              <div
                className="absolute -top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-primary opacity-0 shadow-sm transition group-hover:opacity-100"
                style={{ left: `calc(${pct}% - 7px)` }}
              />
            </div>
            <span className="w-10 font-mono text-xs text-muted-foreground">{fmt(duration)}</span>
          </div>

          {/* Quick actions: Harmony Room, Mute, Full Player */}
          <div className="flex items-center gap-1.5">
            <Link
              to="/community"
              title="Start a Harmony Room"
              className="hidden items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition hover:border-primary/40 hover:text-primary sm:inline-flex"
            >
              <Radio className="h-3.5 w-3.5 text-primary" />
              <span className="hidden xl:inline">Harmony Room</span>
            </Link>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? "Unmute" : "Mute"}
              className="hidden h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground lg:flex"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <Link
              to="/player"
              aria-label="Open full player"
              title="Open full player"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition hover:text-foreground"
            >
              <Maximize2 className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
