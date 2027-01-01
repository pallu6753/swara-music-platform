import { create } from "zustand";
import type {
  PresenceListener,
  RoomPlaybackEvent,
  RoomPlaybackEventType,
  RoomReactionEmoji,
  RoomReactionEvent,
} from "@/lib/services/harmony-rooms";
import type { Track } from "@/lib/music-api";

export type FloatingReaction = RoomReactionEvent & {
  leftPct: number;
};

type RoomSyncState = {
  roomId: string | null;
  roomName: string | null;
  isHost: boolean;
  userId: string | null;
  presenceListeners: PresenceListener[];
  reactions: FloatingReaction[];
  lastDriftMs: number | null;
  syncStatus: "idle" | "broadcasting" | "synced" | "resyncing";
  incomingSeq: number;
  incomingEvent: RoomPlaybackEvent | null;
  sendPlaybackFn: ((event: RoomPlaybackEvent) => void) | null;
  sendReactionFn: ((reaction: RoomReactionEvent) => void) | null;
  onHostTrackEndedFn: (() => Promise<void>) | null;

  enterRoom: (params: {
    roomId: string;
    roomName: string;
    isHost: boolean;
    userId: string;
    sendPlayback: (event: RoomPlaybackEvent) => void;
    sendReaction: (reaction: RoomReactionEvent) => void;
    onHostTrackEnded: () => Promise<void>;
  }) => void;
  exitRoom: () => void;
  setPresenceListeners: (listeners: PresenceListener[]) => void;
  receivePlayback: (event: RoomPlaybackEvent) => void;
  setSyncMetrics: (driftMs: number | null, status: RoomSyncState["syncStatus"]) => void;
  broadcastHostPlayback: (
    type: RoomPlaybackEventType,
    track: Track | null,
    positionSec: number,
  ) => void;
  pushReaction: (reaction: RoomReactionEvent, broadcast?: boolean) => void;
  triggerHostTrackEnded: () => Promise<boolean>;
};

export const useRoomSyncStore = create<RoomSyncState>((set, get) => ({
  roomId: null,
  roomName: null,
  isHost: false,
  userId: null,
  presenceListeners: [],
  reactions: [],
  lastDriftMs: null,
  syncStatus: "idle",
  incomingSeq: 0,
  incomingEvent: null,
  sendPlaybackFn: null,
  sendReactionFn: null,
  onHostTrackEndedFn: null,

  enterRoom: ({ roomId, roomName, isHost, userId, sendPlayback, sendReaction, onHostTrackEnded }) =>
    set({
      roomId,
      roomName,
      isHost,
      userId,
      sendPlaybackFn: sendPlayback,
      sendReactionFn: sendReaction,
      onHostTrackEndedFn: onHostTrackEnded,
      syncStatus: isHost ? "broadcasting" : "synced",
    }),

  exitRoom: () =>
    set({
      roomId: null,
      roomName: null,
      isHost: false,
      userId: null,
      presenceListeners: [],
      reactions: [],
      lastDriftMs: null,
      syncStatus: "idle",
      incomingEvent: null,
      sendPlaybackFn: null,
      sendReactionFn: null,
      onHostTrackEndedFn: null,
    }),

  setPresenceListeners: (presenceListeners) => set({ presenceListeners }),

  receivePlayback: (event) =>
    set((state) => ({
      incomingSeq: state.incomingSeq + 1,
      incomingEvent: event,
    })),

  setSyncMetrics: (lastDriftMs, syncStatus) => set({ lastDriftMs, syncStatus }),

  broadcastHostPlayback: (type, track, positionSec) => {
    const { roomId, isHost, userId, sendPlaybackFn } = get();
    if (!roomId || !isHost || !userId || !sendPlaybackFn) return;
    sendPlaybackFn({
      type,
      track,
      positionSec,
      serverTimestamp: Date.now(),
      senderId: userId,
    });
    set({ syncStatus: "broadcasting" });
  },

  pushReaction: (reaction, broadcast = false) => {
    const leftPct = 14 + Math.floor(Math.random() * 72);
    const floating: FloatingReaction = { ...reaction, leftPct };
    set((s) => ({ reactions: [...s.reactions.slice(-14), floating] }));
    if (broadcast) {
      get().sendReactionFn?.(reaction);
    }
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        set((s) => ({
          reactions: s.reactions.filter((r) => r.id !== reaction.id),
        }));
      }, 2400);
    }
  },

  triggerHostTrackEnded: async () => {
    const { roomId, isHost, onHostTrackEndedFn } = get();
    if (!roomId || !isHost || !onHostTrackEndedFn) return false;
    await onHostTrackEndedFn();
    return true;
  },
}));

export const ROOM_REACTION_EMOJIS: RoomReactionEmoji[] = ["❤️", "🔥", "🎶", "👏"];
