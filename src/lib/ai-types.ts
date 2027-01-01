export type SongwritingPayload = {
  prompt: string;
  mood: string;
  language: "English" | "Kannada" | "Hindi" | "Tamil";
  tempoBpm: number;
};

export type SongwritingOutput = {
  title: string;
  keySignature: string;
  tempoBpm: number;
  chords: string[];
  sections: { label: string; lines: string[] }[];
  rhymeIdeas: string[];
};

export type SyncedLrcLine = {
  timeSec: number;
  original: string;
  transliteration: string;
  translation: string;
};

export type SyncedLyricsPayload = {
  sourceLanguage: string;
  targetLanguage: "en" | "kn" | "hi" | "ta";
  lrcContent: string;
  lines: SyncedLrcLine[];
};
