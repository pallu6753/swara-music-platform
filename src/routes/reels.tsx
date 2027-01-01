import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/layout/AppShell";
import { searchTracks, type Track } from "@/lib/music-api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePlayer } from "@/lib/player-store";
import { useAuth } from "@/hooks/use-auth";
import {
  createReel,
  deleteReel,
  getUserLikedReelIds,
  listPublishedReels,
  toggleReelLike,
  uploadReelMedia,
  type ReelWithCreator,
} from "@/lib/services/reels";
import { toast } from "sonner";
import {
  Heart,
  MessageCircle,
  Share2,
  Music,
  Play,
  Plus,
  ListPlus,
  Upload,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

export const Route = createFileRoute("/reels")({
  head: () => ({ meta: [{ title: "Reels — Swara" }] }),
  component: ReelsPage,
});

const CATEGORIES = [
  { key: "trending", label: "Trending", term: "viral hits 2025" },
  { key: "global", label: "Global", term: "top 40 global" },
  { key: "india", label: "India", term: "bollywood hits" },
  { key: "kannada", label: "Kannada", term: "kannada songs" },
  { key: "tamil", label: "Tamil", term: "tamil hits" },
  { key: "telugu", label: "Telugu", term: "telugu songs" },
  { key: "malayalam", label: "Malayalam", term: "malayalam songs" },
  { key: "hindi", label: "Hindi", term: "hindi songs" },
  { key: "pop", label: "Pop", term: "pop hits" },
  { key: "hiphop", label: "Hip Hop", term: "hip hop" },
  { key: "edm", label: "EDM", term: "edm dance" },
  { key: "lofi", label: "LoFi", term: "lofi chill" },
  { key: "rock", label: "Rock", term: "rock anthems" },
  { key: "classical", label: "Classical", term: "classical music" },
  { key: "indie", label: "Indie", term: "indie rock" },
];

function ReelsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [source, setSource] = useState<"discover" | "community">("discover");
  const [cat, setCat] = useState(CATEGORIES[0]);
  const [showUpload, setShowUpload] = useState(false);
  const [reelTitle, setReelTitle] = useState("");
  const [reelCaption, setReelCaption] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["reels", cat.key],
    queryFn: () => searchTracks(cat.term, 24),
    staleTime: 5 * 60_000,
    enabled: source === "discover",
  });

  const communityReelsQuery = useQuery({
    queryKey: ["community-reels", cat.key],
    queryFn: () => listPublishedReels(cat.key, 24),
    enabled: source === "community",
    retry: false,
  });

  const likedReelsQuery = useQuery({
    queryKey: ["community-reels-likes", user?.id],
    queryFn: () => getUserLikedReelIds(user!.id),
    enabled: Boolean(user?.id && source === "community"),
    retry: false,
  });

  const createReelMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in to publish a Reel");
      if (!mediaFile) throw new Error("Select an audio or video file to upload");
      const isVideo = mediaFile.type.startsWith("video/");
      const mediaUrl = await uploadReelMedia(user.id, mediaFile, isVideo ? "video" : "audio");
      return createReel({
        creatorId: user.id,
        title: reelTitle,
        caption: reelCaption,
        category: cat.key,
        videoUrl: isVideo ? mediaUrl : null,
        audioUrl: isVideo ? null : mediaUrl,
      });
    },
    onSuccess: () => {
      toast.success("Reel published to Swara");
      setReelTitle("");
      setReelCaption("");
      setMediaFile(null);
      setShowUpload(false);
      setSource("community");
      void queryClient.invalidateQueries({ queryKey: ["community-reels"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not upload reel"),
  });

  const likeMutation = useMutation({
    mutationFn: (reelId: string) => toggleReelLike(reelId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["community-reels"] });
      void queryClient.invalidateQueries({ queryKey: ["community-reels-likes", user?.id] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Sign in to like reels"),
  });

  const deleteMutation = useMutation({
    mutationFn: (reelId: string) => deleteReel(reelId),
    onSuccess: () => {
      toast.success("Reel deleted");
      void queryClient.invalidateQueries({ queryKey: ["community-reels"] });
    },
  });

  const reels = useMemo(() => (data ?? []).filter((t) => t.previewUrl), [data]);
  const communityReels = communityReelsQuery.data ?? [];
  const likedSet = useMemo(() => new Set(likedReelsQuery.data ?? []), [likedReelsQuery.data]);

  return (
    <AppShell>
      <div className="mx-auto max-w-md px-4 py-4 sm:px-6 lg:py-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h1 className="font-display text-3xl font-bold">Reels</h1>
          <button
            type="button"
            onClick={() => setShowUpload((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground shadow-xs"
          >
            <Upload className="h-3.5 w-3.5" /> Post Reel
          </button>
        </div>

        <div className="mb-3 flex gap-2">
          <button
            type="button"
            onClick={() => setSource("discover")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              source === "discover"
                ? "bg-foreground text-background"
                : "border border-border bg-card text-muted-foreground"
            }`}
          >
            Discover Previews
          </button>
          <button
            type="button"
            onClick={() => setSource("community")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              source === "community"
                ? "bg-foreground text-background"
                : "border border-border bg-card text-muted-foreground"
            }`}
          >
            Creator Reels
          </button>
        </div>

        {showUpload && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createReelMutation.mutate();
            }}
            className="mb-4 space-y-2.5 rounded-2xl border border-border bg-card p-4 shadow-xs"
          >
            <div className="text-xs font-semibold uppercase tracking-wider text-primary">
              Upload to Swara Reels
            </div>
            <input
              required
              value={reelTitle}
              onChange={(e) => setReelTitle(e.target.value)}
              placeholder="Reel title"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none"
            />
            <input
              value={reelCaption}
              onChange={(e) => setReelCaption(e.target.value)}
              placeholder="Caption (optional)"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none"
            />
            <input
              type="file"
              accept="audio/*,video/*"
              onChange={(e) => setMediaFile(e.target.files?.[0] ?? null)}
              className="w-full text-xs text-muted-foreground"
            />
            <button
              type="submit"
              disabled={!user || createReelMutation.isPending}
              className="w-full rounded-full bg-primary py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50"
            >
              {!user
                ? "Sign in to post"
                : createReelMutation.isPending
                  ? "Uploading…"
                  : "Publish Reel"}
            </button>
          </form>
        )}

        <div className="scrollbar-hidden -mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              onClick={() => setCat(c)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                cat.key === c.key
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {source === "discover" ? (
          <>
            {isLoading && <div className="glass aspect-[9/14] w-full animate-pulse rounded-3xl" />}
            <div className="scrollbar-hidden max-h-[calc(100vh-16rem)] snap-y snap-mandatory space-y-4 overflow-y-scroll pb-4">
              {reels.map((r, i) => (
                <Reel key={r.id} track={r} allTracks={reels} index={i} />
              ))}
            </div>
          </>
        ) : communityReelsQuery.isError ? (
          <div className="rounded-3xl border border-border bg-card p-6 text-center text-xs text-muted-foreground">
            Apply the Phase 2 Supabase migration (`reels` + `reels-media` bucket) to enable Creator
            Reels.
          </div>
        ) : communityReels.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
            No creator reels in this category yet. Click <strong>Post Reel</strong> above to share
            one!
          </div>
        ) : (
          <div className="space-y-4 pb-6">
            {communityReels.map((cr) => (
              <CommunityReelCard
                key={cr.id}
                reel={cr}
                liked={likedSet.has(cr.id)}
                isOwner={user?.id === cr.creator_id}
                onToggleLike={() => likeMutation.mutate(cr.id)}
                onDelete={() => deleteMutation.mutate(cr.id)}
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function CommunityReelCard({
  reel,
  liked,
  isOwner,
  onToggleLike,
  onDelete,
}: {
  reel: ReelWithCreator;
  liked: boolean;
  isOwner: boolean;
  onToggleLike: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="overflow-hidden rounded-3xl border border-border bg-card p-4 shadow-xs">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <div className="text-sm font-semibold">{reel.creatorName}</div>
          <div className="text-xs text-muted-foreground">{reel.creatorHandle}</div>
        </div>
        {isOwner && (
          <button
            type="button"
            onClick={onDelete}
            className="rounded-full p-1.5 text-muted-foreground hover:text-destructive"
            title="Delete reel"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {reel.video_url ? (
        <video
          src={reel.video_url}
          controls
          playsInline
          className="aspect-[9/12] w-full rounded-2xl bg-black object-cover"
        />
      ) : reel.audio_url ? (
        <div className="rounded-2xl border border-border bg-secondary/50 p-4">
          <div className="mb-2 text-sm font-semibold">{reel.title}</div>
          <audio src={reel.audio_url} controls className="w-full" />
        </div>
      ) : null}

      <div className="mt-3 flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold">{reel.title}</div>
          {reel.caption && <p className="text-xs text-muted-foreground">{reel.caption}</p>}
        </div>
        <button
          type="button"
          onClick={onToggleLike}
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-semibold"
        >
          <Heart
            className={`h-4 w-4 ${liked ? "fill-primary text-primary" : "text-muted-foreground"}`}
          />
          {reel.likes_count}
        </button>
      </div>
    </article>
  );
}

function deterministicCount(seed: string, min: number, span: number) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) | 0;
  }
  return min + (Math.abs(h) % span);
}

function Reel({ track, allTracks, index }: { track: Track; allTracks: Track[]; index: number }) {
  const ref = useRef<HTMLElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [liked, setLiked] = useState(false);
  const likes = useMemo(() => deterministicCount(track.id, 1200, 80000), [track.id]);
  const comments = useMemo(() => deterministicCount(`${track.id}-c`, 20, 900), [track.id]);

  const addToLibrary = usePlayer((s) => s.toggleLike);
  const addToQueue = usePlayer((s) => s.addToQueue);
  const playQueue = usePlayer((s) => s.playQueue);
  const pauseGlobal = usePlayer((s) => s.setPlaying);

  // Pause the main player while a reel is showing so audio doesn't overlap
  useEffect(() => {
    if (visible && playing) pauseGlobal(false);
  }, [visible, playing, pauseGlobal]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting && entry.intersectionRatio > 0.6),
      { threshold: [0, 0.6, 1] },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    if (visible) {
      a.currentTime = 0;
      a.play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    } else {
      a.pause();
      setPlaying(false);
    }
  }, [visible]);

  const togglePlay = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused)
      a.play()
        .then(() => setPlaying(true))
        .catch(() => {});
    else {
      a.pause();
      setPlaying(false);
    }
  };

  return (
    <article
      ref={ref as React.RefObject<HTMLElement>}
      className="relative aspect-[9/14] w-full snap-start snap-always overflow-hidden rounded-3xl border border-border bg-zinc-950 shadow-sm"
    >
      <img
        src={track.artworkLarge || track.artwork}
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-40 blur-xl"
      />
      <div className="relative flex h-full flex-col">
        <div className="flex-1" onClick={togglePlay}>
          <div className="flex h-full items-center justify-center">
            <img
              src={track.artworkLarge || track.artwork}
              alt={track.title}
              className={`h-56 w-56 rounded-2xl object-cover shadow-2xl transition-transform ${playing ? "scale-100" : "scale-95 opacity-80"}`}
            />
          </div>
          {!playing && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/85 text-foreground shadow-lg backdrop-blur-md dark:bg-zinc-900/85">
                <Play className="ml-1 h-6 w-6" />
              </div>
            </div>
          )}
        </div>

        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4 pr-16 text-white">
          <div className="text-sm font-semibold">@{track.artist.split(" ")[0].toLowerCase()}</div>
          <div className="mt-1 line-clamp-2 text-sm text-white/80">{track.title}</div>
          <div className="mt-2 flex items-center gap-2 text-xs text-white/90">
            <Music className="h-3 w-3 text-primary" />
            <span className="truncate font-medium">
              {track.title} · {track.artist}
            </span>
          </div>
        </div>

        <div className="absolute bottom-6 right-3 flex flex-col items-center gap-4 text-white">
          <button
            onClick={() => {
              setLiked((v) => !v);
              addToLibrary(track);
            }}
            className="flex flex-col items-center gap-1"
          >
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-md transition ${liked ? "text-primary" : "text-white"}`}
            >
              <Heart className={`h-5 w-5 ${liked ? "fill-primary" : ""}`} />
            </div>
            <span className="text-[10px] font-semibold">
              {(likes + (liked ? 1 : 0)).toLocaleString()}
            </span>
          </button>
          <button className="flex flex-col items-center gap-1">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-md">
              <MessageCircle className="h-5 w-5" />
            </div>
            <span className="text-[10px] font-semibold">{comments}</span>
          </button>
          <button
            onClick={() => addToQueue(track)}
            className="flex flex-col items-center gap-1"
            title="Add to queue"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-md">
              <ListPlus className="h-5 w-5" />
            </div>
            <span className="text-[10px] font-semibold">Queue</span>
          </button>
          <button
            onClick={() => playQueue(allTracks, index)}
            className="flex flex-col items-center gap-1"
            title="Open in player"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-md">
              <Plus className="h-5 w-5" />
            </div>
            <span className="text-[10px] font-semibold">Play</span>
          </button>
          <button className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-md">
            <Share2 className="h-5 w-5" />
          </button>
        </div>

        <div className="absolute inset-x-0 bottom-0 h-0.5 bg-secondary/40">
          <div className="h-full bg-primary transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <audio
        ref={audioRef}
        src={track.previewUrl}
        preload="metadata"
        loop
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          setProgress(el.duration ? (el.currentTime / el.duration) * 100 : 0);
        }}
      />
    </article>
  );
}
