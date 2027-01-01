import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { UniversePrompt } from "@/components/ai/UniversePrompt";
import { playChord } from "@/lib/audio-synth";
import { generateSongwritingSession } from "@/lib/ai-studio.functions";
import type { SongwritingOutput } from "@/lib/ai-types";
import {
  Music2,
  Mic2,
  Guitar,
  Piano,
  Drum,
  Radio,
  Wand2,
  Users2,
  Palette,
  Video,
  Sparkles,
  Play,
  Square,
  Volume2,
  AlertCircle,
} from "lucide-react";

type CreateSearch = { prompt?: string };

export const Route = createFileRoute("/create")({
  head: () => ({ meta: [{ title: "AI Music Studio — Swara" }] }),
  validateSearch: (s: Record<string, unknown>): CreateSearch => ({
    prompt: typeof s.prompt === "string" ? s.prompt : undefined,
  }),
  component: CreatePage,
});

const MOODS = [
  "Warm & Acoustic",
  "Romantic",
  "Upbeat Indie",
  "Late Night Lo-Fi",
  "Devotional",
  "Cinematic",
];
const LANGUAGES = ["English", "Kannada", "Hindi", "Tamil"] as const;

const STUDIOS = [
  {
    icon: Wand2,
    title: "AI Lyrics & Rhyme Co-Pilot",
    desc: "Singable verses in English, Kannada, Hindi & Tamil",
    hue: 245,
    preset: "Write a poetic monsoon chorus with fresh imagery",
  },
  {
    icon: Guitar,
    title: "AI Chord Generator",
    desc: "Playable progressions voiced on warm acoustic synth",
    hue: 30,
    preset: "Acoustic indie progression in G major at 96 BPM",
  },
  {
    icon: Music2,
    title: "AI Song Studio",
    desc: "Full song structure, key signature, and rhythm guide",
    hue: 285,
    preset: "Create a heartfelt acoustic ballad with bridge lift",
  },
  {
    icon: Piano,
    title: "AI Melody & Voicing",
    desc: "Interactive chord voicings and harmonic ideas",
    hue: 195,
    preset: "Dreamy piano progression in Fmaj7 for quiet evenings",
  },
  {
    icon: Mic2,
    title: "Vocal Phrasing Guide",
    desc: "Lyric cadence tuned to your chosen BPM",
    hue: 340,
    preset: "Mid-tempo vocal hook with conversational rhythm",
  },
  {
    icon: Drum,
    title: "Tempo & Groove Sketch",
    desc: "Structured arrangement tailored to tempo",
    hue: 260,
    preset: "Energetic 122 BPM folk-pop groove",
  },
  {
    icon: Users2,
    title: "Band Arrangement",
    desc: "Ideas for guitar, keys, percussion, and vocals",
    hue: 220,
    preset: "Unplugged 4-piece acoustic jam arrangement",
  },
  {
    icon: Radio,
    title: "Harmony Room Setlist",
    desc: "Generate songs ready to share in Harmony Rooms",
    hue: 240,
    preset: "Crowd-pleasing acoustic singalong chorus",
  },
  {
    icon: Palette,
    title: "Concept & Cover Brief",
    desc: "Visual mood and album direction alongside lyrics",
    hue: 15,
    preset: "Minimalist sunrise cover concept for an indie single",
  },
  {
    icon: Video,
    title: "Reel Hook Writer",
    desc: "Tight 30-second chorus ideas for Swara Reels",
    hue: 190,
    preset: "Catchy 30-second Kannada-English fusion hook",
  },
];

function CreatePage() {
  const search = Route.useSearch();
  const [prompt, setPrompt] = useState(
    search.prompt || "Acoustic morning song about coffee and rain in Bengaluru",
  );
  const [mood, setMood] = useState(MOODS[0]);
  const [language, setLanguage] = useState<(typeof LANGUAGES)[number]>("English");
  const [tempoBpm, setTempoBpm] = useState(104);
  const [result, setResult] = useState<SongwritingOutput | null>(null);
  const [setupMessage, setSetupMessage] = useState<string | null>(null);
  const [activeChordIdx, setActiveChordIdx] = useState<number | null>(null);
  const [looping, setLooping] = useState(false);
  const loopTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (search.prompt) setPrompt(search.prompt);
  }, [search.prompt]);

  useEffect(() => {
    return () => {
      if (loopTimerRef.current !== null) window.clearInterval(loopTimerRef.current);
    };
  }, []);

  const generateMutation = useMutation({
    mutationFn: async (text: string) =>
      generateSongwritingSession({
        data: {
          prompt: text,
          mood,
          language,
          tempoBpm,
        },
      }),
    onSuccess: (res) => {
      if (res.ok) {
        setSetupMessage(null);
        setResult(res.data);
        toast.success(`Generated "${res.data.title}"`);
      } else {
        setSetupMessage(res.message);
        if (res.configured) {
          toast.error(res.message);
        }
      }
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : "Could not reach AI Studio server";
      setSetupMessage(msg);
      toast.error(msg);
    },
  });

  const stopProgression = () => {
    if (loopTimerRef.current !== null) {
      window.clearInterval(loopTimerRef.current);
      loopTimerRef.current = null;
    }
    setLooping(false);
    setActiveChordIdx(null);
  };

  const playProgression = (chords: string[], bpm: number) => {
    if (looping) {
      stopProgression();
      return;
    }
    if (!chords.length) return;
    setLooping(true);
    let step = 0;
    const beatSec = Math.max(0.4, (60 / Math.max(50, bpm)) * 2);

    const trigger = () => {
      const idx = step % chords.length;
      setActiveChordIdx(idx);
      playChord(chords[idx], beatSec * 0.95);
      step += 1;
    };

    trigger();
    loopTimerRef.current = window.setInterval(trigger, beatSec * 1000);
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <section className="space-y-5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-accent">
            <Sparkles className="h-3 w-3" /> Swara AI Songwriting & Chord Studio
          </div>
          <h1 className="font-display text-4xl font-bold tracking-tight lg:text-5xl">
            One prompt. <span className="text-aurora">Singable songs & chords.</span>
          </h1>
          <p className="max-w-2xl text-base text-muted-foreground">
            Choose a mood, language, and tempo to co-write natural lyrics and audition chord
            progressions instantly with our warm acoustic synth.
          </p>

          {/* Controls */}
          <div className="grid gap-3 rounded-3xl border border-border bg-card p-4 shadow-xs sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">Mood</label>
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-medium outline-none"
              >
                {MOODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as (typeof LANGUAGES)[number])}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-medium outline-none"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-semibold text-muted-foreground">
                <span>Tempo</span>
                <span className="font-mono text-foreground">{tempoBpm} BPM</span>
              </div>
              <input
                type="range"
                min={60}
                max={170}
                value={tempoBpm}
                onChange={(e) => setTempoBpm(Number(e.target.value))}
                className="mt-2 w-full accent-accent"
              />
            </div>
          </div>

          <UniversePrompt
            value={prompt}
            onChange={setPrompt}
            onSubmitPrompt={(p) => generateMutation.mutate(p)}
            loading={generateMutation.isPending}
          />
        </section>

        {setupMessage && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <div className="font-semibold">Gemini AI Studio setup required</div>
              <p className="mt-0.5 text-xs opacity-90">{setupMessage}</p>
            </div>
          </div>
        )}

        {/* Quick Playable Chord Pad (always usable even before AI generation) */}
        <section className="rounded-3xl border border-border bg-card p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold">
                {result ? `${result.title} · ${result.keySignature}` : "Chord Progression Audition"}
              </h2>
              <p className="text-xs text-muted-foreground">
                Click any chord badge to voice it through the warm acoustic synth.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                playProgression(
                  result?.chords ?? ["Am", "F", "C", "G"],
                  result?.tempoBpm ?? tempoBpm,
                )
              }
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-xs"
            >
              {looping ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" /> Stop Progression
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" /> Play Progression
                </>
              )}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            {(result?.chords ?? ["Am", "F", "C", "G"]).map((chord, idx) => (
              <button
                key={`${chord}-${idx}`}
                type="button"
                onClick={() => {
                  setActiveChordIdx(idx);
                  playChord(chord, 1.3);
                }}
                className={`inline-flex items-center gap-2 rounded-2xl border px-5 py-3 font-display text-lg font-bold transition ${
                  activeChordIdx === idx
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border bg-background text-foreground hover:border-primary/40"
                }`}
              >
                <Volume2 className="h-4 w-4 opacity-75" />
                {chord}
              </button>
            ))}
          </div>
        </section>

        {/* Generated Lyrics & Rhymes */}
        {result && (
          <section className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <div className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-xs">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="font-display text-2xl font-bold">{result.title}</h2>
                <span className="rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
                  {language} · {result.tempoBpm} BPM
                </span>
              </div>
              <div className="space-y-5">
                {result.sections.map((sec, idx) => (
                  <div key={`${sec.label}-${idx}`} className="space-y-1.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-primary">
                      {sec.label}
                    </div>
                    {sec.lines.map((line, li) => (
                      <p key={li} className="text-sm leading-relaxed text-foreground">
                        {line}
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <aside className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-xs">
              <h3 className="font-display text-lg font-bold">Rhyme & Phrasing Ideas</h3>
              <ul className="space-y-2">
                {result.rhymeIdeas.map((idea, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-foreground"
                  >
                    {idea}
                  </li>
                ))}
              </ul>
            </aside>
          </section>
        )}

        {/* Studio Presets */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold">Quick Studio Starters</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {STUDIOS.map((s) => (
              <button
                key={s.title}
                type="button"
                onClick={() => setPrompt(s.preset)}
                className="group relative overflow-hidden rounded-3xl border border-border bg-card p-5 text-left shadow-xs transition hover:border-accent/40 hover:shadow-md"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-accent/10 text-accent">
                  <s.icon className="h-5 w-5" />
                </div>
                <div className="text-lg font-semibold">{s.title}</div>
                <div className="mt-1 text-sm text-muted-foreground">{s.desc}</div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-accent">
                  Load Prompt →
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
