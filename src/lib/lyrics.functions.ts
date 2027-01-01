import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";
import type { SyncedLrcLine } from "./ai-types";

const LyricsRequestSchema = z.object({
  trackId: z.string().trim().min(1),
  title: z.string().trim().min(1).max(200),
  artist: z.string().trim().min(1).max(200),
  album: z.string().trim().max(200).default(""),
  durationSec: z.number().min(5).max(1200).default(30),
  targetLanguage: z.enum(["en", "kn", "hi", "ta"]).default("en"),
});

export type SyncedLyricsResponse =
  | {
      ok: true;
      configured: true;
      cached: boolean;
      sourceLanguage: string;
      targetLanguage: "en" | "kn" | "hi" | "ta";
      lrcContent: string;
      lines: SyncedLrcLine[];
    }
  | {
      ok: false;
      configured: boolean;
      missingKeys: string[];
      message: string;
    };

export const fetchOrGenerateSyncedLyrics = createServerFn({ method: "POST" })
  .validator(LyricsRequestSchema)
  .handler(async ({ data }): Promise<SyncedLyricsResponse> => {
    const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
    const hasSupabaseUrl = Boolean(process.env.SUPABASE_URL?.trim());
    const { hasGeminiKey, generateSyncedLyricsWithGemini } = await import("./gemini.server");

    // 1. Check cache first (via supabaseAdmin if configured, else public client)
    try {
      const client =
        hasServiceRole && hasSupabaseUrl
          ? (await import("@/integrations/supabase/client.server")).supabaseAdmin
          : (await import("@/integrations/supabase/client")).supabase;

      const { data: existing } = await client
        .from("song_lyrics_cache")
        .select("*")
        .eq("track_id", data.trackId)
        .eq("target_language", data.targetLanguage)
        .maybeSingle();

      if (existing) {
        const parsedLines = Array.isArray(existing.lrc_lines)
          ? (existing.lrc_lines as unknown as SyncedLrcLine[])
          : [];
        return {
          ok: true,
          configured: true,
          cached: true,
          sourceLanguage: existing.source_language,
          targetLanguage: data.targetLanguage,
          lrcContent: existing.original_lyrics,
          lines: parsedLines,
        };
      }
    } catch {
      // Fall through cleanly if DB is unreachable or migration isn't applied yet
    }

    // 2. Cache miss: require GEMINI_API_KEY and SUPABASE_SERVICE_ROLE_KEY server-side
    const missingKeys: string[] = [];
    if (!hasGeminiKey()) missingKeys.push("GEMINI_API_KEY");
    if (!hasServiceRole) missingKeys.push("SUPABASE_SERVICE_ROLE_KEY");

    if (missingKeys.length > 0) {
      return {
        ok: false,
        configured: false,
        missingKeys,
        message: `Server setup incomplete for AI lyrics caching. Missing in .env: ${missingKeys.join(", ")}.`,
      };
    }

    try {
      const generated = await generateSyncedLyricsWithGemini({
        title: data.title,
        artist: data.artist,
        album: data.album,
        durationSec: data.durationSec,
        targetLanguage: data.targetLanguage,
      });

      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const translatedText = generated.lines.map((l) => l.translation).join("\n");

      const { error: upsertErr } = await supabaseAdmin.from("song_lyrics_cache").upsert(
        {
          track_id: data.trackId,
          source_language: generated.sourceLanguage,
          target_language: generated.targetLanguage,
          original_lyrics: generated.lrcContent,
          translated_lyrics: translatedText,
          lrc_lines: generated.lines as unknown as Json,
          translation_metadata: {
            model: "gemini-2.5-flash",
            generatedAt: new Date().toISOString(),
          } as unknown as Json,
        },
        { onConflict: "track_id,target_language" },
      );

      if (upsertErr) {
        throw new Error(`Cache write failed: ${upsertErr.message}`);
      }

      return {
        ok: true,
        configured: true,
        cached: false,
        sourceLanguage: generated.sourceLanguage,
        targetLanguage: generated.targetLanguage,
        lrcContent: generated.lrcContent,
        lines: generated.lines,
      };
    } catch (err) {
      return {
        ok: false,
        configured: true,
        missingKeys: [],
        message: err instanceof Error ? err.message : "Failed to generate synced lyrics.",
      };
    }
  });
