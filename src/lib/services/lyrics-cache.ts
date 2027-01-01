import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { SyncedLrcLine } from "@/lib/ai-types";

export type SongLyricsCacheRow = Database["public"]["Tables"]["song_lyrics_cache"]["Row"];

export async function getCachedLyrics(
  trackId: string,
  targetLanguage = "en",
): Promise<SongLyricsCacheRow | null> {
  const { data, error } = await supabase
    .from("song_lyrics_cache")
    .select("*")
    .eq("track_id", trackId)
    .eq("target_language", targetLanguage)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function listCachedLyricsLanguages(trackId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("song_lyrics_cache")
    .select("target_language")
    .eq("track_id", trackId);

  if (error) throw error;
  return (data ?? []).map((row) => row.target_language);
}

/**
 * Parses standard `[mm:ss.xx]` LRC timestamps into sorted SyncedLrcLine entries.
 */
export function parseLrcContent(lrcContent: string): SyncedLrcLine[] {
  const lines: SyncedLrcLine[] = [];
  const regex = /^\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)$/;

  for (const raw of lrcContent.split(/\r?\n/)) {
    const match = regex.exec(raw.trim());
    if (!match) continue;
    const mins = Number(match[1]);
    const secs = Number(match[2]);
    const frac = match[3] ? Number(match[3].padEnd(3, "0")) / 1000 : 0;
    const text = match[4].trim();
    if (!text) continue;
    lines.push({
      timeSec: mins * 60 + secs + frac,
      original: text,
      transliteration: text,
      translation: text,
    });
  }

  return lines.sort((a, b) => a.timeSec - b.timeSec);
}
