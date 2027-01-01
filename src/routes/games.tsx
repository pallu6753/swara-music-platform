import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/hooks/use-auth";
import { getAudioContext, playNote } from "@/lib/audio-synth";
import { detectPitchHz, freqToNoteInfo, friendlyMicErrorMessage } from "@/lib/pitch-detector";
import { searchTracks, type Track } from "@/lib/music-api";
import {
  fetchGameLeaderboard,
  listUserGameScores,
  submitGameScore,
  type GameDifficulty,
  type GameType,
} from "@/lib/services/games";
import { Gamepad2, Music, Zap, Brain, Trophy, Mic2, Mic, Volume2, Play, Timer } from "lucide-react";

export const Route = createFileRoute("/games")({
  head: () => ({ meta: [{ title: "Games — Swara" }] }),
  component: GamesPage,
});

const FEATURED_GAMES: {
  type: GameType;
  title: string;
  desc: string;
  icon: typeof Music;
  hue: number;
}[] = [
  {
    type: "pitch_sniper",
    title: "Pitch Sniper",
    desc: "Match target notes in 4s via mic or piano",
    icon: Mic2,
    hue: 355,
  },
  {
    type: "lyric_blitz",
    title: "Lyric & Track Blitz",
    desc: "5 timed rounds of audio preview trivia",
    icon: Brain,
    hue: 245,
  },
  {
    type: "beat_tap",
    title: "Beat Tap",
    desc: "Tap consistently to the target BPM",
    icon: Trophy,
    hue: 195,
  },
];

const OCTAVE_KEYS: { note: string; label: string; black?: boolean }[] = [
  { note: "C4", label: "C" },
  { note: "C#4", label: "C#", black: true },
  { note: "D4", label: "D" },
  { note: "D#4", label: "D#", black: true },
  { note: "E4", label: "E" },
  { note: "F4", label: "F" },
  { note: "F#4", label: "F#", black: true },
  { note: "G4", label: "G" },
  { note: "G#4", label: "G#", black: true },
  { note: "A4", label: "A" },
  { note: "A#4", label: "A#", black: true },
  { note: "B4", label: "B" },
  { note: "C5", label: "C5" },
];

const NATURAL_NOTES = ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"];

function GamesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedGame, setSelectedGame] = useState<GameType>("pitch_sniper");
  const [difficulty, setDifficulty] = useState<GameDifficulty>("medium");

  const leaderboardQuery = useQuery({
    queryKey: ["game-leaderboard", selectedGame, difficulty],
    queryFn: () => fetchGameLeaderboard(selectedGame, difficulty, 10),
    enabled: Boolean(user),
    retry: false,
  });

  const userScoresQuery = useQuery({
    queryKey: ["user-game-scores", user?.id],
    queryFn: () => listUserGameScores(user!.id, 8),
    enabled: Boolean(user?.id),
    retry: false,
  });

  const submitMutation = useMutation({
    mutationFn: async (payload: {
      gameType: GameType;
      score: number;
      durationSeconds: number;
      completionStatus?: "completed" | "timed_out";
    }) => {
      if (!user) throw new Error("Sign in to save your score to the leaderboard");
      return submitGameScore({
        userId: user.id,
        gameType: payload.gameType,
        score: payload.score,
        xpEarned: Math.max(15, Math.round(payload.score / 8)),
        difficulty,
        completionStatus: payload.completionStatus ?? "completed",
        durationSeconds: payload.durationSeconds,
      });
    },
    onSuccess: (row) => {
      toast.success(`Saved ${row.score} pts (+${row.xp_earned} XP)`);
      void queryClient.invalidateQueries({ queryKey: ["game-leaderboard"] });
      void queryClient.invalidateQueries({ queryKey: ["user-game-scores", user?.id] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not submit score"),
  });

  return (
    <AppShell>
      <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
              <Gamepad2 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight lg:text-4xl">
                Music Games
              </h1>
              <p className="mt-1 text-muted-foreground">
                Train your ear, test your track knowledge, earn XP, and climb the leaderboards.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as GameDifficulty)}
              className="rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold outline-none"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
              <option value="expert">Expert</option>
            </select>
            {!user && (
              <Link
                to="/auth"
                className="rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-sm"
              >
                Sign in for leaderboards
              </Link>
            )}
          </div>
        </div>

        {/* Game Selector */}
        <div className="grid gap-4 sm:grid-cols-3">
          {FEATURED_GAMES.map((g) => {
            const active = selectedGame === g.type;
            return (
              <button
                key={g.type}
                type="button"
                onClick={() => setSelectedGame(g.type)}
                className={`group relative overflow-hidden rounded-3xl border bg-card p-5 text-left shadow-xs transition ${
                  active
                    ? "border-primary ring-2 ring-primary/15"
                    : "border-border hover:border-primary/40"
                }`}
              >
                <div
                  className={`mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-border ${
                    active ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary"
                  }`}
                >
                  <g.icon className="h-5 w-5" />
                </div>
                <div className="font-display text-lg font-bold">{g.title}</div>
                <div className="mt-1 text-xs text-muted-foreground">{g.desc}</div>
              </button>
            );
          })}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          {/* Active Game Arena */}
          <div>
            {selectedGame === "pitch_sniper" && (
              <PitchSniperArena
                difficulty={difficulty}
                canSave={Boolean(user)}
                saving={submitMutation.isPending}
                onFinish={(score, durationSeconds) =>
                  submitMutation.mutate({ gameType: "pitch_sniper", score, durationSeconds })
                }
              />
            )}
            {selectedGame === "lyric_blitz" && (
              <LyricBlitzArena
                difficulty={difficulty}
                canSave={Boolean(user)}
                saving={submitMutation.isPending}
                onFinish={(score, durationSeconds) =>
                  submitMutation.mutate({ gameType: "lyric_blitz", score, durationSeconds })
                }
              />
            )}
            {selectedGame === "beat_tap" && (
              <BeatTapArena
                difficulty={difficulty}
                canSave={Boolean(user)}
                saving={submitMutation.isPending}
                onFinish={(score, durationSeconds) =>
                  submitMutation.mutate({ gameType: "beat_tap", score, durationSeconds })
                }
              />
            )}
          </div>

          {/* Leaderboard & Recent Runs */}
          <section className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">
                Leaderboard · {FEATURED_GAMES.find((g) => g.type === selectedGame)?.title}
              </h2>
              <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold capitalize text-muted-foreground">
                {difficulty}
              </span>
            </div>

            {!user ? (
              <p className="text-sm text-muted-foreground">
                Sign in to view live rankings and record your scores to <code>game_scores</code>.
              </p>
            ) : leaderboardQuery.isError ? (
              <p className="text-xs text-muted-foreground">
                Apply the Phase 2 Supabase migration to activate <code>game_leaderboard</code>.
              </p>
            ) : (leaderboardQuery.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No scores submitted for this mode yet — play a round to set the pace!
              </p>
            ) : (
              <div className="space-y-2">
                {(leaderboardQuery.data ?? []).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-5 font-mono text-xs font-bold text-primary">
                        #{entry.rank}
                      </span>
                      <span className="font-medium">{entry.player_name}</span>
                    </div>
                    <div className="font-mono text-xs font-semibold">
                      {entry.score.toLocaleString()} pts · +{entry.xp_earned} XP
                    </div>
                  </div>
                ))}
              </div>
            )}

            {user && (userScoresQuery.data ?? []).length > 0 && (
              <div className="border-t border-border pt-4">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Your Recent Runs
                </div>
                <div className="space-y-1.5">
                  {(userScoresQuery.data ?? []).slice(0, 5).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between text-xs text-muted-foreground"
                    >
                      <span>
                        {s.game_type} ({s.difficulty})
                      </span>
                      <span className="font-mono font-semibold text-foreground">{s.score} pts</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}

function PitchSniperArena({
  difficulty,
  canSave,
  saving,
  onFinish,
}: {
  difficulty: GameDifficulty;
  canSave: boolean;
  saving: boolean;
  onFinish: (score: number, durationSeconds: number) => void;
}) {
  const ROUNDS = 5;
  const ROUND_SECONDS = 4;

  const pool =
    difficulty === "easy"
      ? NATURAL_NOTES.slice(0, 5)
      : difficulty === "medium"
        ? NATURAL_NOTES
        : OCTAVE_KEYS.map((k) => k.note);

  const [phase, setPhase] = useState<"idle" | "playing" | "done">("idle");
  const [round, setRound] = useState(0);
  const [targetNote, setTargetNote] = useState("C4");
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [feedback, setFeedback] = useState("Match the played note in 4s via mic or keyboard.");
  const [micEnabled, setMicEnabled] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [heardNote, setHeardNote] = useState("--");

  const startAtRef = useRef<number>(Date.now());
  const roundStartRef = useRef<number>(Date.now());
  const resolvedRef = useRef(false);
  const targetRef = useRef(targetNote);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    targetRef.current = targetNote;
  }, [targetNote]);

  const stopMic = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setMicEnabled(false);
  }, []);

  useEffect(() => {
    return () => stopMic();
  }, [stopMic]);

  const launchRound = useCallback(
    (nextRound: number, currentScore: number) => {
      if (nextRound >= ROUNDS) {
        setPhase("done");
        stopMic();
        const elapsed = Math.max(1, Math.round((Date.now() - startAtRef.current) / 1000));
        if (canSave) onFinish(currentScore, elapsed);
        return;
      }
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      resolvedRef.current = false;
      roundStartRef.current = Date.now();
      setRound(nextRound);
      setTargetNote(chosen);
      setTimeLeft(ROUND_SECONDS);
      setFeedback(`Round ${nextRound + 1}/${ROUNDS} — Listen and match!`);
      playNote(chosen, { durationSec: 0.95 });
    },
    [pool, canSave, onFinish, stopMic],
  );

  const handleMatchAttempt = useCallback(
    (note: string, centsError = 0) => {
      if (phase !== "playing" || resolvedRef.current) return;
      const matched = note === targetRef.current && Math.abs(centsError) <= 35;
      if (!matched) {
        setFeedback(`Heard ${note} — target is ${targetRef.current}!`);
        return;
      }
      resolvedRef.current = true;
      const elapsedMs = Date.now() - roundStartRef.current;
      const bonus = Math.max(40, Math.round((ROUND_SECONDS * 1000 - elapsedMs) / 25));
      const pts = 120 + bonus;
      const nextScore = score + pts;
      setScore(nextScore);
      setHits((h) => h + 1);
      setFeedback(`Hit ${note}! +${pts} pts`);
      window.setTimeout(() => launchRound(round + 1, nextScore), 550);
    },
    [phase, score, round, launchRound],
  );

  // Countdown per round
  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => {
      const rem = ROUND_SECONDS - (Date.now() - roundStartRef.current) / 1000;
      if (rem <= 0 && !resolvedRef.current) {
        resolvedRef.current = true;
        setTimeLeft(0);
        setFeedback(`Time's up! Note was ${targetRef.current}.`);
        window.setTimeout(() => launchRound(round + 1, score), 650);
      } else {
        setTimeLeft(Math.max(0, Number(rem.toFixed(1))));
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, round, score, launchRound]);

  const enableMic = async () => {
    setMicError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError("Browser microphone capture unavailable; use the on-screen keyboard.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const ctx = getAudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      const buf = new Float32Array(analyser.fftSize);
      setMicEnabled(true);

      const tick = () => {
        analyser.getFloatTimeDomainData(buf);
        const res = detectPitchHz(buf, ctx.sampleRate, 0.016);
        if (res) {
          const info = freqToNoteInfo(res.hz, res.rms);
          setHeardNote(info.note);
          if (info.note === targetRef.current && Math.abs(info.cents) <= 35) {
            handleMatchAttempt(info.note, info.cents);
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      setMicError(friendlyMicErrorMessage(err));
    }
  };

  const startGame = () => {
    startAtRef.current = Date.now();
    setScore(0);
    setHits(0);
    setPhase("playing");
    launchRound(0, 0);
  };

  return (
    <section className="space-y-5 rounded-3xl border border-border bg-card p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Pitch Sniper</h2>
          <p className="text-xs text-muted-foreground">{feedback}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => (micEnabled ? stopMic() : void enableMic())}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              micEnabled
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-background"
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            {micEnabled ? `Mic: ${heardNote}` : "Enable Mic"}
          </button>
          <button
            type="button"
            onClick={startGame}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground shadow-xs"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {phase === "playing" ? "Restart" : "Start 5 Rounds"}
          </button>
        </div>
      </div>

      {micError && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {micError}
        </div>
      )}

      <div className="grid grid-cols-3 gap-3 rounded-2xl border border-border bg-background p-4 text-center">
        <div>
          <div className="text-[11px] text-muted-foreground">Round</div>
          <div className="font-display text-xl font-bold">
            {phase === "idle" ? `0/${ROUNDS}` : `${Math.min(ROUNDS, round + 1)}/${ROUNDS}`}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-muted-foreground">Timer</div>
          <div className="font-mono text-xl font-bold text-primary">{timeLeft.toFixed(1)}s</div>
        </div>
        <div>
          <div className="text-[11px] text-muted-foreground">Score</div>
          <div className="font-mono text-xl font-bold text-accent">{score}</div>
        </div>
      </div>

      {phase === "playing" && (
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => playNote(targetNote, { durationSec: 0.9 })}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-1.5 text-xs font-semibold hover:border-primary/40"
          >
            <Volume2 className="h-3.5 w-3.5 text-primary" /> Replay Target Note
          </button>
        </div>
      )}

      {/* Interactive 1-Octave Piano Keyboard */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-muted-foreground">
          Virtual 1-Octave Keyboard (C4 – C5)
        </div>
        <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-13">
          {OCTAVE_KEYS.map((k) => (
            <button
              key={k.note}
              type="button"
              onClick={() => {
                playNote(k.note, { durationSec: 0.65 });
                handleMatchAttempt(k.note, 0);
              }}
              className={`flex h-20 flex-col items-center justify-end rounded-xl border p-2 text-xs font-semibold transition active:scale-95 ${
                k.black
                  ? "border-zinc-800 bg-zinc-900 text-white hover:bg-zinc-800"
                  : "border-border bg-background text-foreground hover:border-primary/50 hover:bg-secondary/60"
              }`}
            >
              <span>{k.label}</span>
            </button>
          ))}
        </div>
      </div>

      {phase === "done" && (
        <div className="rounded-2xl border border-accent/30 bg-accent/10 p-4 text-center text-sm font-semibold text-accent">
          Finished! Matched {hits}/{ROUNDS} notes · Final Score: {score} pts
          {saving ? " · Saving…" : !canSave ? " · Sign in to save to leaderboard" : ""}
        </div>
      )}
    </section>
  );
}

function LyricBlitzArena({
  difficulty,
  canSave,
  saving,
  onFinish,
}: {
  difficulty: GameDifficulty;
  canSave: boolean;
  saving: boolean;
  onFinish: (score: number, durationSeconds: number) => void;
}) {
  const ROUNDS = 5;
  const ROUND_SECONDS = difficulty === "easy" ? 15 : difficulty === "medium" ? 12 : 9;

  const tracksQuery = useQuery({
    queryKey: ["lyric-blitz-pool"],
    queryFn: () => searchTracks("bollywood indie pop hits", 20),
    staleTime: 10 * 60_000,
  });

  const [phase, setPhase] = useState<"idle" | "playing" | "done">("idle");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [targetTrack, setTargetTrack] = useState<Track | null>(null);
  const [options, setOptions] = useState<Track[]>([]);
  const [statusMsg, setStatusMsg] = useState(
    "Identify the song & artist from the 30s audio preview.",
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const startAtRef = useRef<number>(Date.now());
  const roundStartRef = useRef<number>(Date.now());
  const answeredRef = useRef(false);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
    }
  }, []);

  useEffect(() => () => stopAudio(), [stopAudio]);

  const startRound = useCallback(
    (nextIdx: number, currentScore: number) => {
      const pool = (tracksQuery.data ?? []).filter((t) => Boolean(t.previewUrl));
      if (nextIdx >= ROUNDS || pool.length < 4) {
        stopAudio();
        setPhase("done");
        const elapsed = Math.max(1, Math.round((Date.now() - startAtRef.current) / 1000));
        if (canSave && nextIdx >= ROUNDS) onFinish(currentScore, elapsed);
        return;
      }

      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      const chosen = shuffled[0];
      const choices = shuffled.slice(0, 4).sort(() => Math.random() - 0.5);

      answeredRef.current = false;
      roundStartRef.current = Date.now();
      setRound(nextIdx);
      setTargetTrack(chosen);
      setOptions(choices);
      setTimeLeft(ROUND_SECONDS);
      setStatusMsg(`Round ${nextIdx + 1}/${ROUNDS} — Which track is playing?`);

      if (!audioRef.current) audioRef.current = new Audio();
      audioRef.current.src = chosen.previewUrl;
      audioRef.current.currentTime = 0;
      void audioRef.current.play().catch(() => {});
    },
    [tracksQuery.data, ROUND_SECONDS, canSave, onFinish, stopAudio],
  );

  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => {
      const rem = ROUND_SECONDS - (Date.now() - roundStartRef.current) / 1000;
      if (rem <= 0 && !answeredRef.current) {
        answeredRef.current = true;
        setTimeLeft(0);
        setStatusMsg(`Time's up! It was "${targetTrack?.title}".`);
        window.setTimeout(() => startRound(round + 1, score), 900);
      } else {
        setTimeLeft(Math.max(0, Number(rem.toFixed(1))));
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, ROUND_SECONDS, round, score, targetTrack?.title, startRound]);

  const pickOption = (choice: Track) => {
    if (phase !== "playing" || answeredRef.current || !targetTrack) return;
    answeredRef.current = true;
    const isCorrect = choice.id === targetTrack.id;
    let nextScore = score;
    if (isCorrect) {
      const speedBonus = Math.round(timeLeft * 15);
      const pts = 150 + speedBonus;
      nextScore += pts;
      setScore(nextScore);
      setCorrectCount((c) => c + 1);
      setStatusMsg(`Correct! "${targetTrack.title}" (+${pts} pts)`);
    } else {
      setStatusMsg(`Close — it was "${targetTrack.title}" by ${targetTrack.artist}.`);
    }
    window.setTimeout(() => startRound(round + 1, nextScore), 900);
  };

  const beginBlitz = () => {
    startAtRef.current = Date.now();
    setScore(0);
    setCorrectCount(0);
    setPhase("playing");
    startRound(0, 0);
  };

  return (
    <section className="space-y-5 rounded-3xl border border-border bg-card p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Lyric & Track Blitz</h2>
          <p className="text-xs text-muted-foreground">{statusMsg}</p>
        </div>
        <button
          type="button"
          disabled={tracksQuery.isLoading || (tracksQuery.data?.length ?? 0) < 4}
          onClick={beginBlitz}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-xs disabled:opacity-50"
        >
          <Zap className="h-3.5 w-3.5" />
          {tracksQuery.isLoading
            ? "Loading Tracks…"
            : phase === "playing"
              ? "Restart Blitz"
              : "Start 5 Rounds"}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 rounded-2xl border border-border bg-background p-4 text-center">
        <div>
          <div className="text-[11px] text-muted-foreground">Round</div>
          <div className="font-display text-xl font-bold">
            {phase === "idle" ? `0/${ROUNDS}` : `${Math.min(ROUNDS, round + 1)}/${ROUNDS}`}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-muted-foreground">Timer</div>
          <div className="inline-flex items-center gap-1 font-mono text-xl font-bold text-primary">
            <Timer className="h-4 w-4" />
            {timeLeft.toFixed(1)}s
          </div>
        </div>
        <div>
          <div className="text-[11px] text-muted-foreground">Score</div>
          <div className="font-mono text-xl font-bold text-accent">{score}</div>
        </div>
      </div>

      {phase === "playing" && (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => pickOption(opt)}
              className="flex items-center gap-3 rounded-2xl border border-border bg-background p-3 text-left transition hover:border-primary/40 hover:bg-secondary/60"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Music className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{opt.title}</div>
                <div className="truncate text-xs text-muted-foreground">{opt.artist}</div>
              </div>
            </button>
          ))}
        </div>
      )}

      {phase === "done" && (
        <div className="rounded-2xl border border-accent/30 bg-accent/10 p-4 text-center text-sm font-semibold text-accent">
          Blitz Complete! {correctCount}/{ROUNDS} correct · Final Score: {score} pts
          {saving ? " · Saving…" : !canSave ? " · Sign in to save to leaderboard" : ""}
        </div>
      )}
    </section>
  );
}

function BeatTapArena({
  difficulty,
  canSave,
  saving,
  onFinish,
}: {
  difficulty: GameDifficulty;
  canSave: boolean;
  saving: boolean;
  onFinish: (score: number, durationSeconds: number) => void;
}) {
  const [taps, setTaps] = useState<number[]>([]);
  const sessionStartRef = useRef<number | null>(null);

  const estimatedBpm = (() => {
    if (taps.length < 2) return 0;
    const intervals = taps.slice(1).map((t, i) => t - taps[i]);
    const avgMs = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    return avgMs > 0 ? Math.round(60_000 / avgMs) : 0;
  })();

  const targetBpm =
    difficulty === "easy" ? 90 : difficulty === "medium" ? 120 : difficulty === "hard" ? 140 : 160;

  const handleTap = () => {
    const now = Date.now();
    if (!sessionStartRef.current) sessionStartRef.current = now;
    setTaps((prev) => [...prev.slice(-15), now]);
  };

  const submitTapSession = () => {
    const accuracyBonus = Math.max(0, 100 - Math.abs(estimatedBpm - targetBpm) * 2);
    const score = Math.round(taps.length * 25 + accuracyBonus * 5);
    const durationSeconds = sessionStartRef.current
      ? Math.max(1, Math.round((Date.now() - sessionStartRef.current) / 1000))
      : 5;
    onFinish(score, durationSeconds);
    setTaps([]);
    sessionStartRef.current = null;
  };

  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Beat Tap Challenge</h2>
          <p className="text-xs text-muted-foreground">
            Tap steadily at <span className="font-semibold text-foreground">{targetBpm} BPM</span>{" "}
            and submit your score.
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border border-border bg-background p-6">
        <div className="font-mono text-3xl font-bold text-primary">
          {estimatedBpm || "--"}{" "}
          <span className="text-sm font-normal text-muted-foreground">BPM</span>
        </div>
        <button
          type="button"
          onClick={handleTap}
          className="h-24 w-24 rounded-full bg-primary text-sm font-bold text-primary-foreground shadow-md transition active:scale-95"
        >
          TAP ({taps.length})
        </button>
        <button
          type="button"
          disabled={taps.length < 4 || !canSave || saving}
          onClick={submitTapSession}
          className="rounded-full bg-accent px-5 py-2 text-xs font-semibold text-accent-foreground disabled:opacity-50"
        >
          {saving ? "Saving…" : !canSave ? "Sign in to submit" : "Submit Score"}
        </button>
      </div>
    </section>
  );
}
