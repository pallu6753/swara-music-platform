import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SongwritingOutput } from "./ai-types";

const SongwritingInputSchema = z.object({
  prompt: z.string().trim().min(3).max(600),
  mood: z.string().trim().min(1).max(60).default("Warm & Acoustic"),
  language: z.enum(["English", "Kannada", "Hindi", "Tamil"]).default("English"),
  tempoBpm: z.number().min(50).max(200).default(104),
});

export type GenerateSongwritingResponse =
  | {
      ok: true;
      configured: true;
      data: SongwritingOutput;
    }
  | {
      ok: false;
      configured: boolean;
      message: string;
    };

export const generateSongwritingSession = createServerFn({ method: "POST" })
  .validator(SongwritingInputSchema)
  .handler(async ({ data }): Promise<GenerateSongwritingResponse> => {
    const { hasGeminiKey, generateSongwritingWithGemini } = await import("./gemini.server");
    if (!hasGeminiKey()) {
      return {
        ok: false,
        configured: false,
        message:
          "GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to your .env file and restart the dev server to enable AI songwriting.",
      };
    }

    try {
      const output = await generateSongwritingWithGemini(data);
      return { ok: true, configured: true, data: output };
    } catch (err) {
      return {
        ok: false,
        configured: true,
        message: err instanceof Error ? err.message : "AI songwriting request failed.",
      };
    }
  });
