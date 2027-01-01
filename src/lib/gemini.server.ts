// Server-only Gemini API client.
// SECURITY: Never import this file at top level in routes or *.functions.ts —
// always dynamically import inside a `.handler(...)` so GEMINI_API_KEY stays server-only.

import type {
  SongwritingOutput,
  SongwritingPayload,
  SyncedLrcLine,
  SyncedLyricsPayload,
} from "./ai-types";

export function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

async function callGeminiJson<T>(systemInstruction: string, userPrompt: string): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.75,
        },
      }),
    },
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini API request failed (${res.status}): ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error("Gemini API returned an empty response.");
  }
  return JSON.parse(rawText) as T;
}

export async function generateSongwritingWithGemini(
  input: SongwritingPayload,
): Promise<SongwritingOutput> {
  const systemInstruction = `You are Swara's songwriting & music theory co-pilot.
Return strict JSON with keys:
- "title": string
- "keySignature": string (e.g., "C Major" or "A Minor")
- "tempoBpm": number
- "chords": string[] (4 to 6 standard playable chord symbols like "Am", "F", "C", "G", "Dm7", "Em")
- "sections": Array<{ "label": string, "lines": string[] }> (Verse 1, Chorus, Bridge — natural, poetic, singable lines matching the requested language; avoid generic AI clichés like "neon shadows", "symphony of souls", "echoes in the void")
- "rhymeIdeas": string[] (4 to 6 fresh end-rhyme word pairs or phrases in the requested language).`;

  const userPrompt = `Write a song outline and chord progression.
Prompt: ${input.prompt}
Mood: ${input.mood}
Language: ${input.language}
Tempo: ${input.tempoBpm} BPM`;

  return callGeminiJson<SongwritingOutput>(systemInstruction, userPrompt);
}

const LANG_LABELS: Record<"en" | "kn" | "hi" | "ta", string> = {
  en: "English",
  kn: "Kannada",
  hi: "Hindi",
  ta: "Tamil",
};

export async function generateSyncedLyricsWithGemini(input: {
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  targetLanguage: "en" | "kn" | "hi" | "ta";
}): Promise<SyncedLyricsPayload> {
  const targetName = LANG_LABELS[input.targetLanguage];
  const safeDuration = Math.max(20, Math.min(300, Math.round(input.durationSec || 30)));

  const systemInstruction = `You are Swara's multilingual lyricist and transliteration specialist.
Return strict JSON with keys:
- "sourceLanguage": string (ISO code like "en", "kn", "hi", "ta")
- "targetLanguage": "${input.targetLanguage}"
- "lines": Array<{ "timeSec": number, "original": string, "transliteration": string, "translation": string }>
Generate 6 to 10 timestamped lines spaced evenly between 0 and ${safeDuration - 2} seconds matching the song's likely theme, mood, and title/artist language, with accurate ${targetName} translation and clean phonetic Roman transliteration.`;

  const userPrompt = `Track: "${input.title}" by ${input.artist} (Album: ${input.album}).
Target translation language: ${targetName} (${input.targetLanguage}).
Preview duration: ${safeDuration} seconds.`;

  const result = await callGeminiJson<{
    sourceLanguage: string;
    lines: SyncedLrcLine[];
  }>(systemInstruction, userPrompt);

  const lines = (result.lines ?? []).map((line) => ({
    timeSec: Math.max(0, Number(line.timeSec) || 0),
    original: String(line.original ?? ""),
    transliteration: String(line.transliteration ?? ""),
    translation: String(line.translation ?? ""),
  }));

  const formatTimestamp = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = (sec % 60).toFixed(2).padStart(5, "0");
    return `[${String(mins).padStart(2, "0")}:${rem}]`;
  };

  const lrcContent = lines.map((l) => `${formatTimestamp(l.timeSec)} ${l.original}`).join("\n");

  return {
    sourceLanguage: result.sourceLanguage || "auto",
    targetLanguage: input.targetLanguage,
    lrcContent,
    lines,
  };
}
