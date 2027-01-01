import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import type { Track } from "@/lib/music-api";

export type ReelRow = Database["public"]["Tables"]["reels"]["Row"];

export type ReelWithCreator = ReelRow & {
  creatorName: string;
  creatorHandle: string;
};

export async function listPublishedReels(
  category?: string,
  limit = 24,
): Promise<ReelWithCreator[]> {
  let query = supabase
    .from("reels")
    .select("*")
    .eq("status", "published")
    .eq("visibility", "public")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (category && category !== "all" && category !== "trending") {
    query = query.eq("category", category);
  }

  const { data, error } = await query;
  if (error) throw error;
  const reels = data ?? [];
  if (!reels.length) return [];

  const creatorIds = Array.from(new Set(reels.map((r) => r.creator_id)));
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name, username")
    .in("id", creatorIds);

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  return reels.map((r) => {
    const prof = profileMap.get(r.creator_id);
    const display = prof?.display_name || prof?.username || "Swara Creator";
    const handle = prof?.username
      ? `@${prof.username}`
      : `@${display.toLowerCase().replace(/[^a-z0-9]+/g, "") || "creator"}`;
    return {
      ...r,
      creatorName: display,
      creatorHandle: handle,
    };
  });
}

export async function getUserLikedReelIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase.from("reel_likes").select("reel_id").eq("user_id", userId);
  if (error) throw error;
  return (data ?? []).map((r) => r.reel_id);
}

export async function uploadReelMedia(
  userId: string,
  file: File,
  folder: "audio" | "video" | "thumbnail",
): Promise<string> {
  const sanitized = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${userId}/${folder}-${Date.now()}-${sanitized}`;
  const { error } = await supabase.storage.from("reels-media").upload(path, file, {
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw error;

  const { data } = supabase.storage.from("reels-media").getPublicUrl(path);
  return data.publicUrl;
}

export async function createReel(input: {
  creatorId: string;
  title: string;
  caption?: string;
  category?: string;
  audioUrl?: string | null;
  videoUrl?: string | null;
  thumbnailUrl?: string | null;
  track?: Track | null;
  visibility?: "public" | "unlisted" | "private";
  status?: "draft" | "published" | "archived";
}): Promise<ReelRow> {
  const { data, error } = await supabase
    .from("reels")
    .insert({
      creator_id: input.creatorId,
      title: input.title.trim(),
      caption: input.caption?.trim() || null,
      category: input.category || "trending",
      audio_url: input.audioUrl ?? input.track?.previewUrl ?? null,
      video_url: input.videoUrl ?? null,
      thumbnail_url:
        input.thumbnailUrl ?? input.track?.artworkLarge ?? input.track?.artwork ?? null,
      track_id: input.track?.id ?? null,
      track_json: (input.track as unknown as Json) ?? null,
      visibility: input.visibility ?? "public",
      status: input.status ?? "published",
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function toggleReelLike(
  reelId: string,
): Promise<{ liked: boolean; likesCount: number }> {
  const { data, error } = await supabase.rpc("toggle_reel_like", { _reel_id: reelId });
  if (error) throw error;
  const row = data?.[0];
  return {
    liked: Boolean(row?.liked),
    likesCount: row?.likes_count ?? 0,
  };
}

export async function deleteReel(reelId: string): Promise<void> {
  const { error } = await supabase.from("reels").delete().eq("id", reelId);
  if (error) throw error;
}
