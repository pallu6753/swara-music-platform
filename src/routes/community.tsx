import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { CreatorPortrait } from "@/components/music/SongCard";
import { TRENDING_ARTISTS } from "@/lib/mock-data";
import { useAuth } from "@/hooks/use-auth";
import { searchTracks, type Track } from "@/lib/music-api";
import { usePlayer } from "@/lib/player-store";
import { ROOM_REACTION_EMOJIS, useRoomSyncStore } from "@/lib/room-sync-store";
import {
  addTrackToRoomQueue,
  advanceToTopVotedQueueTrack,
  createHarmonyRoom,
  createHarmonyRoomRealtimeSession,
  endHarmonyRoom,
  joinHarmonyRoom,
  leaveHarmonyRoom,
  listActiveHarmonyRooms,
  listRoomParticipants,
  listRoomQueue,
  markQueueItemStatus,
  removeRoomQueueItem,
  subscribeToActiveRooms,
  updateRoomPlaybackState,
  upvoteRoomQueueItem,
  type HarmonyRoomWithHost,
  type RoomReactionEmoji,
} from "@/lib/services/harmony-rooms";
import {
  Users,
  Radio,
  Plus,
  Lock,
  Globe,
  ThumbsUp,
  Trash2,
  Play,
  Pause,
  SkipForward,
  LogOut,
  Search,
  Sparkles,
  Power,
  Activity,
} from "lucide-react";

export const Route = createFileRoute("/community")({
  head: () => ({ meta: [{ title: "Harmony Rooms & Community — Swara" }] }),
  component: CommunityPage,
});

function CommunityPage() {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const currentTrack = usePlayer((s) => s.queue[s.index]);
  const playing = usePlayer((s) => s.playing);
  const togglePlay = usePlayer((s) => s.toggle);
  const playQueue = usePlayer((s) => s.playQueue);

  const presenceListeners = useRoomSyncStore((s) => s.presenceListeners);
  const reactions = useRoomSyncStore((s) => s.reactions);
  const syncStatus = useRoomSyncStore((s) => s.syncStatus);
  const lastDriftMs = useRoomSyncStore((s) => s.lastDriftMs);
  const enterRoom = useRoomSyncStore((s) => s.enterRoom);
  const exitRoom = useRoomSyncStore((s) => s.exitRoom);
  const setPresenceListeners = useRoomSyncStore((s) => s.setPresenceListeners);
  const receivePlayback = useRoomSyncStore((s) => s.receivePlayback);
  const pushReaction = useRoomSyncStore((s) => s.pushReaction);
  const broadcastHostPlayback = useRoomSyncStore((s) => s.broadcastHostPlayback);

  const [activeRoom, setActiveRoom] = useState<HarmonyRoomWithHost | null>(null);
  const [roomName, setRoomName] = useState("");
  const [roomDesc, setRoomDesc] = useState("");
  const [roomVibe, setRoomVibe] = useState("Indie / Acoustic");
  const [isPublic, setIsPublic] = useState(true);
  const [maxParticipants, setMaxParticipants] = useState(25);
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [privateRoomIdInput, setPrivateRoomIdInput] = useState("");
  const [trackQuery, setTrackQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(trackQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [trackQuery]);

  const roomsQuery = useQuery({
    queryKey: ["harmony-rooms", "list"],
    queryFn: () => listActiveHarmonyRooms(24),
    retry: false,
  });

  const participantsQuery = useQuery({
    queryKey: ["harmony-room-participants", activeRoom?.id],
    queryFn: () => listRoomParticipants(activeRoom!.id),
    enabled: Boolean(activeRoom?.id && user),
    retry: false,
  });

  const queueQuery = useQuery({
    queryKey: ["harmony-room-queue", activeRoom?.id],
    queryFn: () => listRoomQueue(activeRoom!.id),
    enabled: Boolean(activeRoom?.id && user),
    retry: false,
  });

  const searchQuery = useQuery({
    queryKey: ["harmony-room-search", debouncedQuery],
    queryFn: () => searchTracks(debouncedQuery, 8),
    enabled: debouncedQuery.length > 1 && Boolean(activeRoom?.id),
  });

  useEffect(() => {
    return subscribeToActiveRooms(() => {
      void queryClient.invalidateQueries({ queryKey: ["harmony-rooms"] });
    });
  }, [queryClient]);

  const handleHostAdvance = useCallback(async () => {
    if (!activeRoom || !user || activeRoom.host_id !== user.id) return;
    const nextTrack = await advanceToTopVotedQueueTrack(activeRoom.id);
    if (nextTrack) {
      playQueue([nextTrack], 0);
      await updateRoomPlaybackState(activeRoom.id, {
        track: nextTrack,
        isPlaying: true,
        positionSec: 0,
      }).catch(() => {});
      broadcastHostPlayback("TRACK_CHANGE", nextTrack, 0);
      toast.info(`Auto-playing top voted track: ${nextTrack.title}`);
      void queryClient.invalidateQueries({ queryKey: ["harmony-room-queue", activeRoom.id] });
    }
  }, [activeRoom, user, playQueue, broadcastHostPlayback, queryClient]);

  // Bind Supabase Realtime Presence + Broadcast + Postgres changes for activeRoom
  useEffect(() => {
    if (!activeRoom?.id || !user) return;
    const myName = profile?.display_name || user.email?.split("@")[0] || "Listener";

    const session = createHarmonyRoomRealtimeSession(
      activeRoom.id,
      {
        userId: user.id,
        displayName: myName,
        avatarUrl: profile?.avatar_url ?? null,
        joinedAt: Date.now(),
      },
      {
        onPresenceSync: (listeners) => setPresenceListeners(listeners),
        onPlaybackEvent: (event) => receivePlayback(event),
        onReaction: (reaction) => pushReaction(reaction, false),
        onRoomChange: () => {
          void queryClient.invalidateQueries({ queryKey: ["harmony-rooms"] });
        },
        onQueueChange: () => {
          void queryClient.invalidateQueries({
            queryKey: ["harmony-room-queue", activeRoom.id],
          });
        },
        onParticipantsChange: () => {
          void queryClient.invalidateQueries({
            queryKey: ["harmony-room-participants", activeRoom.id],
          });
          void queryClient.invalidateQueries({ queryKey: ["harmony-rooms"] });
        },
      },
    );

    enterRoom({
      roomId: activeRoom.id,
      roomName: activeRoom.name,
      isHost: activeRoom.host_id === user.id,
      userId: user.id,
      sendPlayback: session.sendPlayback,
      sendReaction: session.sendReaction,
      onHostTrackEnded: handleHostAdvance,
    });

    // If joining as a listener while a track is already playing in DB, sync immediately
    if (activeRoom.host_id !== user.id && activeRoom.current_track_json) {
      const roomTrack = activeRoom.current_track_json as unknown as Track;
      const elapsedSec = activeRoom.is_playing
        ? Math.max(0, (Date.now() - new Date(activeRoom.last_synced_at).getTime()) / 1000)
        : 0;
      receivePlayback({
        type: activeRoom.is_playing ? "PLAY" : "PAUSE",
        track: roomTrack,
        positionSec: Number(activeRoom.playback_position_sec || 0) + elapsedSec,
        serverTimestamp: Date.now(),
        senderId: activeRoom.host_id,
      });
    }

    return () => {
      session.destroy();
      exitRoom();
    };
  }, [
    activeRoom?.id,
    activeRoom?.name,
    activeRoom?.host_id,
    activeRoom?.current_track_json,
    activeRoom?.is_playing,
    activeRoom?.last_synced_at,
    activeRoom?.playback_position_sec,
    user,
    profile?.display_name,
    profile?.avatar_url,
    enterRoom,
    exitRoom,
    setPresenceListeners,
    receivePlayback,
    pushReaction,
    handleHostAdvance,
    queryClient,
  ]);

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in to create a Harmony Room");
      return createHarmonyRoom({
        hostId: user.id,
        name: roomName,
        description: roomDesc,
        vibe: roomVibe,
        isPublic,
        maxParticipants,
        currentTrack,
      });
    },
    onSuccess: (room) => {
      toast.success(
        room.is_public
          ? `Room "${room.name}" is live`
          : `Private room created — Invite code: ${room.invite_code}`,
      );
      setRoomName("");
      setRoomDesc("");
      setActiveRoom({ ...room, hostName: "You" });
      void queryClient.invalidateQueries({ queryKey: ["harmony-rooms"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not create room"),
  });

  const joinMutation = useMutation({
    mutationFn: async ({ roomId, inviteCode }: { roomId: string; inviteCode?: string }) => {
      return joinHarmonyRoom(roomId, inviteCode);
    },
    onSuccess: (room) => {
      toast.success(`Joined "${room.name}"`);
      setActiveRoom(room);
      void queryClient.invalidateQueries({ queryKey: ["harmony-rooms"] });
      void queryClient.invalidateQueries({ queryKey: ["harmony-room-participants", room.id] });
      void queryClient.invalidateQueries({ queryKey: ["harmony-room-queue", room.id] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to join room"),
  });

  const leaveMutation = useMutation({
    mutationFn: async (roomId: string) => leaveHarmonyRoom(roomId),
    onSuccess: () => {
      setActiveRoom(null);
      exitRoom();
      toast.info("Left Harmony Room");
      void queryClient.invalidateQueries({ queryKey: ["harmony-rooms"] });
    },
  });

  const endMutation = useMutation({
    mutationFn: async (roomId: string) => endHarmonyRoom(roomId),
    onSuccess: () => {
      setActiveRoom(null);
      exitRoom();
      toast.success("Harmony Room ended");
      void queryClient.invalidateQueries({ queryKey: ["harmony-rooms"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not end room"),
  });

  const addQueueMutation = useMutation({
    mutationFn: async (track: Track) => {
      if (!user || !activeRoom) throw new Error("Join a room first");
      return addTrackToRoomQueue(activeRoom.id, user.id, track, (queueQuery.data?.length ?? 0) + 1);
    },
    onSuccess: () => {
      toast.success("Added to room queue");
      void queryClient.invalidateQueries({
        queryKey: ["harmony-room-queue", activeRoom?.id],
      });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not add track"),
  });

  const upvoteMutation = useMutation({
    mutationFn: (itemId: string) => upvoteRoomQueueItem(itemId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["harmony-room-queue", activeRoom?.id],
      });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not upvote"),
  });

  const removeQueueMutation = useMutation({
    mutationFn: (itemId: string) => removeRoomQueueItem(itemId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["harmony-room-queue", activeRoom?.id],
      });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not remove"),
  });

  const sendEmoji = (emoji: RoomReactionEmoji) => {
    if (!user) return;
    const senderName = profile?.display_name || user.email?.split("@")[0] || "Listener";
    pushReaction(
      {
        id: `${user.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        emoji,
        senderName,
        sentAt: Date.now(),
      },
      true,
    );
  };

  const playFromQueueAsHost = async (itemId: string, track: Track) => {
    if (!activeRoom || user?.id !== activeRoom.host_id) {
      playQueue([track], 0);
      return;
    }
    await markQueueItemStatus(itemId, "playing").catch(() => {});
    playQueue([track], 0);
    await updateRoomPlaybackState(activeRoom.id, {
      track,
      isPlaying: true,
      positionSec: 0,
    }).catch(() => {});
    broadcastHostPlayback("TRACK_CHANGE", track, 0);
    void queryClient.invalidateQueries({ queryKey: ["harmony-room-queue", activeRoom.id] });
  };

  const rooms = roomsQuery.data ?? [];
  const participants = participantsQuery.data ?? [];
  const queueItems = queueQuery.data ?? [];
  const isRoomHost = Boolean(activeRoom && user?.id === activeRoom.host_id);
  const displayTrack =
    currentTrack || (activeRoom?.current_track_json as unknown as Track | undefined);

  return (
    <AppShell>
      <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
              <Radio className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight lg:text-4xl">
                Harmony Rooms
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Real-time group listening (&lt;150ms drift sync), live Presence, and democratic
                co-queues.
              </p>
            </div>
          </div>

          {!user && (
            <Link
              to="/auth"
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm"
            >
              Sign in to host or join
            </Link>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="min-w-0 space-y-6">
            {/* Active Room Workspace */}
            {activeRoom && (
              <section className="rounded-3xl border border-primary/30 bg-card p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                        <span className="h-2 w-2 rounded-full bg-primary" /> Live
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
                        <Activity className="h-3 w-3" />
                        {syncStatus === "broadcasting"
                          ? "Host Broadcasting"
                          : syncStatus === "resyncing"
                            ? `Resyncing (${lastDriftMs ?? 0}ms)`
                            : lastDriftMs !== null
                              ? `Synced (${lastDriftMs}ms drift)`
                              : "Realtime Ready"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {activeRoom.is_public
                          ? "Public"
                          : `Private · Code: ${activeRoom.invite_code ?? "Protected"}`}
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-display text-2xl font-bold">{activeRoom.name}</h2>
                    {activeRoom.description && (
                      <p className="mt-1 text-sm text-muted-foreground">{activeRoom.description}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {isRoomHost && (
                      <button
                        type="button"
                        onClick={() => endMutation.mutate(activeRoom.id)}
                        disabled={endMutation.isPending}
                        className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-3.5 py-1.5 text-xs font-semibold text-destructive"
                      >
                        <Power className="h-3.5 w-3.5" /> End Room
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => leaveMutation.mutate(activeRoom.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-semibold hover:bg-secondary"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Leave
                    </button>
                  </div>
                </div>

                {/* Room Stage + Floating Reactions */}
                <div className="relative mt-5 overflow-hidden rounded-2xl border border-border bg-background p-4">
                  {/* Floating emoji reactions overlay */}
                  <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
                    {reactions.map((r) => (
                      <div
                        key={r.id}
                        className="animate-float-reaction absolute bottom-3 flex items-center gap-1 rounded-full bg-card/90 px-2.5 py-1 text-lg shadow-sm"
                        style={{ left: `${r.leftPct}%` }}
                      >
                        <span>{r.emoji}</span>
                        <span className="text-[10px] font-medium text-muted-foreground">
                          {r.senderName}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      {displayTrack ? (
                        <>
                          <img
                            src={displayTrack.artwork}
                            alt={displayTrack.title}
                            className="h-14 w-14 shrink-0 rounded-xl border border-border object-cover shadow-xs"
                          />
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                              Room Stage
                            </div>
                            <div className="truncate text-base font-bold">{displayTrack.title}</div>
                            <div className="truncate text-xs text-muted-foreground">
                              {displayTrack.artist}
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="text-sm text-muted-foreground">
                          Queue a track below and press play to start synchronized listening.
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isRoomHost && displayTrack && (
                        <>
                          <button
                            type="button"
                            onClick={togglePlay}
                            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-xs"
                          >
                            {playing ? (
                              <>
                                <Pause className="h-3.5 w-3.5" /> Pause Room
                              </>
                            ) : (
                              <>
                                <Play className="h-3.5 w-3.5 fill-current" /> Play Room
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleHostAdvance()}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-2 text-xs font-semibold hover:bg-secondary"
                          >
                            <SkipForward className="h-3.5 w-3.5" /> Next Voted
                          </button>
                        </>
                      )}

                      <div className="flex items-center gap-1 rounded-full border border-border bg-card p-1">
                        {ROOM_REACTION_EMOJIS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => sendEmoji(emoji)}
                            className="flex h-8 w-8 items-center justify-center rounded-full text-base transition hover:scale-110 hover:bg-secondary"
                            title={`Send ${emoji}`}
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid gap-6 md:grid-cols-2">
                  {/* Queue Search & Collaborative Queue */}
                  <div className="space-y-3">
                    <h3 className="font-display text-base font-bold">
                      Room Queue ({queueItems.length})
                    </h3>
                    <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
                      <Search className="h-4 w-4 text-muted-foreground" />
                      <input
                        value={trackQuery}
                        onChange={(e) => setTrackQuery(e.target.value)}
                        placeholder="Search tracks to add to queue…"
                        className="w-full bg-transparent text-sm outline-none"
                      />
                    </div>

                    {searchQuery.data && searchQuery.data.length > 0 && (
                      <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-border bg-background p-2">
                        {searchQuery.data.map((track) => (
                          <div
                            key={track.id}
                            className="flex items-center justify-between gap-2 rounded-lg p-1.5 hover:bg-secondary/60"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <img
                                src={track.artwork}
                                alt=""
                                className="h-8 w-8 rounded-md object-cover"
                              />
                              <div className="min-w-0">
                                <div className="truncate text-xs font-semibold">{track.title}</div>
                                <div className="truncate text-[11px] text-muted-foreground">
                                  {track.artist}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => addQueueMutation.mutate(track)}
                              className="shrink-0 rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground"
                            >
                              + Queue
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="space-y-2">
                      {queueItems.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                          Queue is empty. Search a track above to queue it up!
                        </div>
                      ) : (
                        queueItems.map((item) => {
                          const t = item.track_json as unknown as Track;
                          return (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background p-2.5"
                            >
                              <button
                                type="button"
                                onClick={() => void playFromQueueAsHost(item.id, t)}
                                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                              >
                                <img
                                  src={t.artwork}
                                  alt=""
                                  className="h-10 w-10 rounded-lg object-cover"
                                />
                                <div className="min-w-0">
                                  <div className="truncate text-xs font-semibold">{t.title}</div>
                                  <div className="truncate text-[11px] text-muted-foreground">
                                    {t.artist}
                                  </div>
                                </div>
                              </button>
                              <div className="flex items-center gap-1.5">
                                {isRoomHost && (
                                  <button
                                    type="button"
                                    onClick={() => void playFromQueueAsHost(item.id, t)}
                                    className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary"
                                    title="Broadcast track to room"
                                  >
                                    <Play className="h-3.5 w-3.5 fill-current" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => upvoteMutation.mutate(item.id)}
                                  className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-1 text-xs font-semibold hover:border-primary/40"
                                >
                                  <ThumbsUp className="h-3 w-3 text-primary" />
                                  {item.upvotes}
                                </button>
                                {(user?.id === item.added_by || isRoomHost) && (
                                  <button
                                    type="button"
                                    onClick={() => removeQueueMutation.mutate(item.id)}
                                    className="p-1 text-muted-foreground hover:text-destructive"
                                    title="Remove"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Live Presence + Persisted Participants */}
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-display text-base font-bold">
                        Live Presence ({presenceListeners.length} online)
                      </h3>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {presenceListeners.map((listener) => (
                          <div
                            key={listener.userId}
                            className="inline-flex items-center gap-2 rounded-full border border-border bg-background py-1 pl-1 pr-3 text-xs font-medium"
                          >
                            {listener.avatarUrl ? (
                              <img
                                src={listener.avatarUrl}
                                alt={listener.displayName}
                                className="h-6 w-6 rounded-full object-cover"
                              />
                            ) : (
                              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-[11px] font-bold text-primary">
                                {listener.displayName.charAt(0).toUpperCase()}
                              </span>
                            )}
                            <span>{listener.displayName}</span>
                            <span className="h-2 w-2 rounded-full bg-emerald-500" />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Room Roster ({participants.length}/{activeRoom.max_participants})
                      </h4>
                      {participants.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/10 text-xs font-bold text-accent">
                              {p.displayName.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-sm font-medium">{p.displayName}</span>
                          </div>
                          <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                            {p.role}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Active Harmony Rooms Lobby */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold">Active Rooms</h2>
                <span className="text-xs text-muted-foreground">{rooms.length} live</span>
              </div>

              {roomsQuery.isError && (
                <div className="rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200">
                  Supabase Harmony Rooms endpoint returned an error. Confirm `.env` points to
                  `https://oeukqykhoiylyohazixb.supabase.co` and run the Phase 2 SQL migrations in
                  Supabase SQL Editor.
                </div>
              )}

              {rooms.length === 0 && !roomsQuery.isLoading && !roomsQuery.isError && (
                <div className="rounded-3xl border border-dashed border-border bg-card p-8 text-center">
                  <Sparkles className="mx-auto h-6 w-6 text-primary" />
                  <div className="mt-2 font-display text-lg font-bold">No active Harmony Rooms</div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Create a room using the studio panel to start listening together.
                  </p>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                {rooms.map((room) => (
                  <div
                    key={room.id}
                    className="flex flex-col justify-between rounded-2xl border border-border bg-card p-4 shadow-xs"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                          {room.is_public ? (
                            <Globe className="h-3 w-3" />
                          ) : (
                            <Lock className="h-3 w-3" />
                          )}
                          {room.vibe || "Live Jam"}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                          <Users className="h-3.5 w-3.5" />
                          {room.current_listeners}/{room.max_participants}
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold">{room.name}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {room.description || `Hosted by ${room.hostName}`}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!user || joinMutation.isPending}
                      onClick={() => joinMutation.mutate({ roomId: room.id })}
                      className="mt-4 w-full rounded-full bg-primary py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-95 disabled:opacity-50"
                    >
                      {user ? "Join Room" : "Sign in to join"}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right Sidebar: Create Room + Join Private + Suggested Artists */}
          <aside className="space-y-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate();
              }}
              className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-xs"
            >
              <div className="flex items-center gap-2 font-display text-base font-bold">
                <Plus className="h-4 w-4 text-primary" /> Create Harmony Room
              </div>
              <input
                required
                minLength={2}
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Room name (e.g., Bengaluru Acoustic)"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
              <input
                value={roomDesc}
                onChange={(e) => setRoomDesc(e.target.value)}
                placeholder="Description or theme"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={roomVibe}
                  onChange={(e) => setRoomVibe(e.target.value)}
                  placeholder="Vibe"
                  className="rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-primary"
                />
                <input
                  type="number"
                  min={2}
                  max={500}
                  value={maxParticipants}
                  onChange={(e) => setMaxParticipants(Number(e.target.value) || 25)}
                  className="rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-primary"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                />
                Public room (discoverable in lobby)
              </label>
              <button
                type="submit"
                disabled={!user || createMutation.isPending}
                className="w-full rounded-full bg-primary py-2.5 text-xs font-semibold text-primary-foreground shadow-xs transition hover:opacity-95 disabled:opacity-50"
              >
                {createMutation.isPending ? "Creating…" : "Launch Harmony Room"}
              </button>
            </form>

            {/* Join Private Room by Invite */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (privateRoomIdInput.trim()) {
                  joinMutation.mutate({
                    roomId: privateRoomIdInput.trim(),
                    inviteCode: inviteCodeInput.trim() || undefined,
                  });
                }
              }}
              className="space-y-2.5 rounded-3xl border border-border bg-card p-5 shadow-xs"
            >
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Lock className="h-4 w-4 text-accent" /> Join Private Room
              </div>
              <input
                value={privateRoomIdInput}
                onChange={(e) => setPrivateRoomIdInput(e.target.value)}
                placeholder="Room UUID"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none"
              />
              <input
                value={inviteCodeInput}
                onChange={(e) => setInviteCodeInput(e.target.value)}
                placeholder="Invite code"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none"
              />
              <button
                type="submit"
                disabled={!user || joinMutation.isPending}
                className="w-full rounded-full border border-border bg-secondary py-2 text-xs font-semibold hover:bg-secondary/80 disabled:opacity-50"
              >
                Join with Invite
              </button>
            </form>

            <div className="rounded-3xl border border-border bg-card p-4 shadow-xs">
              <div className="text-sm font-semibold">Featured Swara Creators</div>
              <div className="mt-3 space-y-3">
                {TRENDING_ARTISTS.slice(0, 4).map((a) => (
                  <div key={a.id} className="flex items-center gap-3">
                    <CreatorPortrait name={a.name} searchTerm={a.searchTerm} size={40} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{a.name}</div>
                      <div className="text-xs text-muted-foreground">{a.followers}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
