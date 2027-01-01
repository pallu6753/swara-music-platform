import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import type { Track } from "@/lib/music-api";

export type HarmonyRoomRow = Database["public"]["Tables"]["harmony_rooms"]["Row"];
export type RoomParticipantRow = Database["public"]["Tables"]["room_participants"]["Row"];
export type RoomQueueItemRow = Database["public"]["Tables"]["room_queue_items"]["Row"];

export type HarmonyRoomWithHost = HarmonyRoomRow & {
  hostName?: string;
};

export type RoomParticipantWithProfile = RoomParticipantRow & {
  displayName: string;
  avatarUrl: string | null;
};

export type PresenceListener = {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  joinedAt: number;
};

export type RoomPlaybackEventType = "PLAY" | "PAUSE" | "SEEK" | "TRACK_CHANGE";

export type RoomPlaybackEvent = {
  type: RoomPlaybackEventType;
  track: Track | null;
  positionSec: number;
  serverTimestamp: number;
  senderId: string;
};

export type RoomReactionEmoji = "❤️" | "🔥" | "🎶" | "👏";

export type RoomReactionEvent = {
  id: string;
  emoji: RoomReactionEmoji;
  senderName: string;
  sentAt: number;
};

export async function listActiveHarmonyRooms(limit = 20): Promise<HarmonyRoomWithHost[]> {
  const { data, error } = await supabase
    .from("harmony_rooms")
    .select("*")
    .eq("status", "active")
    .order("current_listeners", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  const rooms = data ?? [];
  if (!rooms.length) return [];

  const hostIds = Array.from(new Set(rooms.map((r) => r.host_id)));
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name, username")
    .in("id", hostIds);

  const hostMap = new Map(
    (profiles ?? []).map((p) => [p.id, p.display_name || p.username || "Host"]),
  );

  return rooms.map((room) => ({
    ...room,
    hostName: hostMap.get(room.host_id) ?? "Swara Host",
  }));
}

export async function createHarmonyRoom(input: {
  hostId: string;
  name: string;
  description?: string;
  vibe?: string;
  isPublic?: boolean;
  maxParticipants?: number;
  currentTrack?: Track;
}): Promise<HarmonyRoomRow> {
  const isPublic = input.isPublic ?? true;
  const inviteCode = isPublic ? null : Math.random().toString(36).slice(2, 8).toUpperCase();

  const { data, error } = await supabase
    .from("harmony_rooms")
    .insert({
      host_id: input.hostId,
      name: input.name.trim(),
      description: input.description?.trim() || null,
      vibe: input.vibe?.trim() || "Live Jam",
      is_public: isPublic,
      invite_code: inviteCode,
      max_participants: input.maxParticipants ?? 50,
      current_track_id: input.currentTrack?.id ?? null,
      current_track_json: (input.currentTrack as unknown as Json) ?? null,
      is_playing: Boolean(input.currentTrack),
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateRoomPlaybackState(
  roomId: string,
  patch: {
    track?: Track | null;
    isPlaying: boolean;
    positionSec: number;
  },
): Promise<void> {
  const { error } = await supabase
    .from("harmony_rooms")
    .update({
      ...(patch.track !== undefined
        ? {
            current_track_id: patch.track?.id ?? null,
            current_track_json: (patch.track as unknown as Json) ?? null,
          }
        : {}),
      is_playing: patch.isPlaying,
      playback_position_sec: Math.max(0, Number(patch.positionSec.toFixed(3))),
      last_synced_at: new Date().toISOString(),
    })
    .eq("id", roomId);

  if (error) throw error;
}

export async function endHarmonyRoom(roomId: string): Promise<void> {
  const { error } = await supabase
    .from("harmony_rooms")
    .update({ status: "ended", ended_at: new Date().toISOString(), is_playing: false })
    .eq("id", roomId);
  if (error) throw error;
}

export async function joinHarmonyRoom(
  roomId: string,
  inviteCode?: string,
): Promise<HarmonyRoomRow> {
  const { data, error } = await supabase.rpc("join_harmony_room", {
    _room_id: roomId,
    _invite_code: inviteCode,
  });
  if (error) throw error;
  return data;
}

export async function leaveHarmonyRoom(roomId: string): Promise<void> {
  const { error } = await supabase.rpc("leave_harmony_room", { _room_id: roomId });
  if (error) throw error;
}

export async function listRoomParticipants(roomId: string): Promise<RoomParticipantWithProfile[]> {
  const { data, error } = await supabase
    .from("room_participants")
    .select("*")
    .eq("room_id", roomId)
    .order("joined_at", { ascending: true });

  if (error) throw error;
  const participants = data ?? [];
  if (!participants.length) return [];

  const userIds = Array.from(new Set(participants.map((p) => p.user_id)));
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name, username, avatar_url")
    .in("id", userIds);

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  return participants.map((p) => {
    const prof = profileMap.get(p.user_id);
    return {
      ...p,
      displayName: prof?.display_name || prof?.username || "Listener",
      avatarUrl: prof?.avatar_url ?? null,
    };
  });
}

export async function listRoomQueue(roomId: string): Promise<RoomQueueItemRow[]> {
  const { data, error } = await supabase
    .from("room_queue_items")
    .select("*")
    .eq("room_id", roomId)
    .in("status", ["queued", "playing"])
    .order("upvotes", { ascending: false })
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function addTrackToRoomQueue(
  roomId: string,
  userId: string,
  track: Track,
  position = 0,
): Promise<RoomQueueItemRow> {
  const { data, error } = await supabase
    .from("room_queue_items")
    .insert({
      room_id: roomId,
      added_by: userId,
      track_id: track.id,
      track_json: track as unknown as Json,
      position,
      status: "queued",
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function markQueueItemStatus(
  itemId: string,
  status: "queued" | "playing" | "played" | "removed",
): Promise<void> {
  const { error } = await supabase.from("room_queue_items").update({ status }).eq("id", itemId);
  if (error) throw error;
}

export async function advanceToTopVotedQueueTrack(roomId: string): Promise<Track | null> {
  // Mark any currently playing queue items as played
  await supabase
    .from("room_queue_items")
    .update({ status: "played" })
    .eq("room_id", roomId)
    .eq("status", "playing");

  const { data: candidates, error } = await supabase
    .from("room_queue_items")
    .select("*")
    .eq("room_id", roomId)
    .eq("status", "queued")
    .order("upvotes", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(1);

  if (error || !candidates?.length) return null;
  const nextItem = candidates[0];
  await markQueueItemStatus(nextItem.id, "playing");
  return nextItem.track_json as unknown as Track;
}

export async function upvoteRoomQueueItem(itemId: string): Promise<RoomQueueItemRow> {
  const { data, error } = await supabase.rpc("upvote_room_queue_item", { _item_id: itemId });
  if (error) throw error;
  return data;
}

export async function removeRoomQueueItem(itemId: string): Promise<void> {
  const { error } = await supabase.from("room_queue_items").delete().eq("id", itemId);
  if (error) throw error;
}

export function subscribeToActiveRooms(onChange: () => void) {
  const channel = supabase
    .channel("swara-harmony-rooms-lobby")
    .on("postgres_changes", { event: "*", schema: "public", table: "harmony_rooms" }, () =>
      onChange(),
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

export function createHarmonyRoomRealtimeSession(
  roomId: string,
  me: PresenceListener,
  handlers: {
    onPresenceSync: (listeners: PresenceListener[]) => void;
    onPlaybackEvent: (event: RoomPlaybackEvent) => void;
    onReaction: (reaction: RoomReactionEvent) => void;
    onRoomChange: () => void;
    onQueueChange: () => void;
    onParticipantsChange: () => void;
  },
) {
  const channel = supabase.channel(`swara-harmony-room-${roomId}`, {
    config: {
      broadcast: { self: false },
      presence: { key: me.userId },
    },
  });

  channel
    .on("presence", { event: "sync" }, () => {
      const state = channel.presenceState<PresenceListener>();
      const flattened: PresenceListener[] = [];
      Object.values(state).forEach((entries) => {
        if (entries.length) flattened.push(entries[0]);
      });
      handlers.onPresenceSync(flattened);
    })
    .on("broadcast", { event: "playback" }, ({ payload }) => {
      if (payload) handlers.onPlaybackEvent(payload as RoomPlaybackEvent);
    })
    .on("broadcast", { event: "reaction" }, ({ payload }) => {
      if (payload) handlers.onReaction(payload as RoomReactionEvent);
    })
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "harmony_rooms", filter: `id=eq.${roomId}` },
      () => handlers.onRoomChange(),
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "room_queue_items", filter: `room_id=eq.${roomId}` },
      () => handlers.onQueueChange(),
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "room_participants", filter: `room_id=eq.${roomId}` },
      () => handlers.onParticipantsChange(),
    )
    .subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await channel.track(me);
      }
    });

  return {
    sendPlayback: (event: RoomPlaybackEvent) => {
      void channel.send({
        type: "broadcast",
        event: "playback",
        payload: event,
      });
    },
    sendReaction: (reaction: RoomReactionEvent) => {
      void channel.send({
        type: "broadcast",
        event: "reaction",
        payload: reaction,
      });
    },
    destroy: () => {
      void supabase.removeChannel(channel);
    },
  };
}
