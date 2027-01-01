import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/hooks/use-auth";
import {
  getAudioContext,
  isTanpuraDroneActive,
  noteNameToFreq,
  playNote,
  startTanpuraDrone,
  stopTanpuraDrone,
} from "@/lib/audio-synth";
import {
  detectPitchHz,
  freqToNoteInfo,
  friendlyMicErrorMessage,
  PitchSmoother,
} from "@/lib/pitch-detector";
import {
  ACADEMY_COURSES,
  listAcademyProgress,
  recordAcademyPractice,
  type AcademyCourseCatalogItem,
} from "@/lib/services/academy";
import {
  GraduationCap,
  PlayCircle,
  CheckCircle2,
  Mic,
  MicOff,
  Music,
  Volume2,
  Radio,
  Sparkles,
} from "lucide-react";

function CourseCoverImage({ course }: { course: AcademyCourseCatalogItem }) {
  const [tier, setTier] = useState<"primary" | "fallback" | "icon">("primary");

  if (tier === "icon") {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-t-xl bg-gradient-to-br from-[#1E1B4B] to-[#312E81]">
        <Music className="h-10 w-10 text-indigo-200/90" />
      </div>
    );
  }

  return (
    <img
      src={tier === "primary" ? course.imageUrl : course.fallbackImageUrl}
      alt={course.title}
      loading="lazy"
      onError={() => setTier((prev) => (prev === "primary" ? "fallback" : "icon"))}
      className="h-40 w-full rounded-t-xl object-cover transition duration-300 group-hover:scale-105"
    />
  );
}

export const Route = createFileRoute("/academy")({
  head: () => ({ meta: [{ title: "Academy & AI Vocal Coach — Swara" }] }),
  component: AcademyPage,
});

type WarmupMode = "sargam" | "western";

const WARMUP_SCALES: Record<WarmupMode, { label: string; note: string }[]> = {
  sargam: [
    { label: "Sa", note: "C4" },
    { label: "Re", note: "D4" },
    { label: "Ga", note: "E4" },
    { label: "Ma", note: "F4" },
    { label: "Pa", note: "G4" },
    { label: "Dha", note: "A4" },
    { label: "Ni", note: "B4" },
    { label: "Sa'", note: "C5" },
  ],
  western: [
    { label: "Do", note: "C4" },
    { label: "Re", note: "D4" },
    { label: "Mi", note: "E4" },
    { label: "Fa", note: "F4" },
    { label: "Sol", note: "G4" },
    { label: "La", note: "A4" },
    { label: "Ti", note: "B4" },
    { label: "Do'", note: "C5" },
  ],
};

function AcademyPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [mode, setMode] = useState<WarmupMode>("sargam");
  const [targetIdx, setTargetIdx] = useState(0);
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [droneOn, setDroneOn] = useState(false);
  const [detectedNote, setDetectedNote] = useState<string>("--");
  const [detectedHz, setDetectedHz] = useState<number | null>(null);
  const [targetCentsDiff, setTargetCentsDiff] = useState<number | null>(null);
  const [sessionAccuracy, setSessionAccuracy] = useState<number | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const traceRef = useRef<(number | null)[]>([]);
  const statsRef = useRef({ samples: 0, onPitch: 0 });
  const targetNoteRef = useRef<string>("C4");
  const smootherRef = useRef(new PitchSmoother(0.32));

  const activeScale = WARMUP_SCALES[mode];
  const currentTarget = activeScale[targetIdx] ?? activeScale[0];

  useEffect(() => {
    targetNoteRef.current = currentTarget.note;
  }, [currentTarget.note]);

  const progressQuery = useQuery({
    queryKey: ["academy-progress", user?.id],
    queryFn: () => listAcademyProgress(user!.id),
    enabled: Boolean(user?.id),
    retry: false,
  });

  const practiceMutation = useMutation({
    mutationFn: async (input: {
      courseSlug: string;
      lessonSlug: string;
      progressPct: number;
      pitchAccuracyPct?: number | null;
    }) => {
      if (!user) throw new Error("Sign in to track your Academy progress");
      return recordAcademyPractice({
        userId: user.id,
        courseSlug: input.courseSlug,
        lessonSlug: input.lessonSlug,
        progressPct: input.progressPct,
        pitchAccuracyPct: input.pitchAccuracyPct,
      });
    },
    onSuccess: (row) => {
      toast.success(`Saved Academy progress (${row.progress_pct}%)`);
      void queryClient.invalidateQueries({ queryKey: ["academy-progress", user?.id] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Could not save progress"),
  });

  const drawCanvas = useCallback((centsError: number | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Top section: Cents Gauge (-50 to +50)
    const gaugeY = 34;
    const padX = 28;
    const barW = w - padX * 2;
    const centerX = w / 2;

    ctx.fillStyle = "#F4F4F5";
    ctx.fillRect(padX, gaugeY - 8, barW, 16);

    // Sweet spot (±15 cents)
    const sweetW = (30 / 100) * barW;
    ctx.fillStyle = "rgba(16, 185, 129, 0.22)";
    ctx.fillRect(centerX - sweetW / 2, gaugeY - 8, sweetW, 16);

    // Center tick
    ctx.strokeStyle = "#10B981";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX, gaugeY - 14);
    ctx.lineTo(centerX, gaugeY + 14);
    ctx.stroke();

    if (centsError !== null) {
      const clamped = Math.max(-50, Math.min(50, centsError));
      const needleX = centerX + (clamped / 50) * (barW / 2);
      const inTune = Math.abs(centsError) <= 15;
      ctx.fillStyle = inTune ? "#10B981" : "#FF5A5F";
      ctx.beginPath();
      ctx.arc(needleX, gaugeY, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bottom section: Scrolling pitch trace
    const traceTop = 66;
    const traceH = h - traceTop - 16;
    const midY = traceTop + traceH / 2;

    ctx.strokeStyle = "#E4E4E7";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, midY);
    ctx.lineTo(w - padX, midY);
    ctx.stroke();

    const pts = traceRef.current;
    if (pts.length > 1) {
      ctx.strokeStyle = "#4F46E5";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      let started = false;
      pts.forEach((val, i) => {
        if (val === null) {
          started = false;
          return;
        }
        const x = padX + (i / Math.max(1, pts.length - 1)) * barW;
        const clamped = Math.max(-50, Math.min(50, val));
        const y = midY - (clamped / 50) * (traceH / 2 - 4);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.stroke();
    }
  }, []);

  const stopMic = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    smootherRef.current.reset();
    setMicActive(false);
  }, []);

  useEffect(() => {
    drawCanvas(null);
    return () => {
      stopMic();
      if (isTanpuraDroneActive()) stopTanpuraDrone();
    };
  }, [drawCanvas, stopMic]);

  const startMic = async () => {
    setMicError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setMicError("Your browser does not support live microphone capture.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
      });
      streamRef.current = stream;

      const ctx = getAudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);

      const buffer = new Float32Array(analyser.fftSize);
      statsRef.current = { samples: 0, onPitch: 0 };
      traceRef.current = [];
      setSessionAccuracy(null);
      setMicActive(true);

      const loop = () => {
        analyser.getFloatTimeDomainData(buffer);
        const raw = detectPitchHz(buffer, ctx.sampleRate, 0.015);
        const smoothedHz = smootherRef.current.push(raw?.hz ?? null);

        if (smoothedHz) {
          const info = freqToNoteInfo(smoothedHz, raw?.rms ?? 0);
          const targetHz = noteNameToFreq(targetNoteRef.current);
          const diffCents = Math.round(1200 * Math.log2(smoothedHz / targetHz));

          // Clamp display trace if sung within 1 octave of target
          const clampedDiff = Math.max(-50, Math.min(50, diffCents));
          traceRef.current = [...traceRef.current.slice(-90), clampedDiff];

          statsRef.current.samples += 1;
          if (Math.abs(diffCents) <= 25) {
            statsRef.current.onPitch += 1;
          }
          const acc = Math.round((statsRef.current.onPitch / statsRef.current.samples) * 100);
          setDetectedNote(info.note);
          setDetectedHz(Math.round(smoothedHz * 10) / 10);
          setTargetCentsDiff(diffCents);
          setSessionAccuracy(acc);
          drawCanvas(diffCents);
        } else {
          traceRef.current = [...traceRef.current.slice(-90), null];
          setDetectedNote("--");
          setDetectedHz(null);
          setTargetCentsDiff(null);
          drawCanvas(null);
        }

        rafRef.current = requestAnimationFrame(loop);
      };

      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      setMicError(friendlyMicErrorMessage(err));
      stopMic();
    }
  };

  const toggleDrone = () => {
    if (droneOn) {
      stopTanpuraDrone();
      setDroneOn(false);
    } else {
      startTanpuraDrone(noteNameToFreq("C3"));
      setDroneOn(true);
    }
  };

  const coachingTip = (() => {
    if (!micActive) return "Press Start Mic Coach, play a reference note, and sing steadily.";
    if (targetCentsDiff === null) return "Listening… sing the target note clearly into your mic.";
    if (Math.abs(targetCentsDiff) <= 15) return "Locked on pitch! Hold steady breath support.";
    if (targetCentsDiff < -15)
      return `Slightly flat (${targetCentsDiff}¢) — lift your soft palate slightly.`;
    return `Slightly sharp (+${targetCentsDiff}¢) — relax jaw and ease breath pressure.`;
  })();

  const saveVocalSession = () => {
    const vocalCourse = ACADEMY_COURSES[0];
    const existing = (progressQuery.data ?? []).find(
      (p) => p.course_slug === vocalCourse.courseSlug && p.lesson_slug === vocalCourse.lessonSlug,
    );
    const nextPct = Math.min(100, Number(existing?.progress_pct ?? 0) + 25);
    practiceMutation.mutate({
      courseSlug: vocalCourse.courseSlug,
      lessonSlug: vocalCourse.lessonSlug,
      progressPct: nextPct,
      pitchAccuracyPct: sessionAccuracy ?? 85,
    });
  };

  const progressMap = new Map(
    (progressQuery.data ?? []).map((p) => [`${p.course_slug}:${p.lesson_slug}`, p]),
  );

  return (
    <AppShell>
      <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground shadow-sm">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight lg:text-4xl">
                Learning Academy
              </h1>
              <p className="mt-1 text-muted-foreground">
                Real-time AI Vocal Pitch Coach, Sargam warmups, and guided instrument tracks.
              </p>
            </div>
          </div>

          {!user && (
            <Link
              to="/auth"
              className="rounded-full bg-accent px-5 py-2.5 text-xs font-semibold text-accent-foreground shadow-sm"
            >
              Sign in to save progress
            </Link>
          )}
        </div>

        {/* Interactive AI Vocal Pitch Coach */}
        <section className="rounded-3xl border border-border bg-card p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
                <Sparkles className="h-3.5 w-3.5" /> AI Vocal Coach
              </div>
              <h2 className="mt-0.5 font-display text-2xl font-bold">
                Live Pitch Trainer & Warmup Studio
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-full border border-border bg-secondary p-1">
                <button
                  type="button"
                  onClick={() => setMode("sargam")}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    mode === "sargam"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground"
                  }`}
                >
                  Sargam
                </button>
                <button
                  type="button"
                  onClick={() => setMode("western")}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    mode === "western"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground"
                  }`}
                >
                  Western
                </button>
              </div>

              <button
                type="button"
                onClick={toggleDrone}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  droneOn
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-border bg-background text-foreground hover:bg-secondary"
                }`}
              >
                <Radio className="h-3.5 w-3.5" />
                {droneOn ? "Tanpura Drone: On" : "Tanpura Drone"}
              </button>

              <button
                type="button"
                onClick={() => (micActive ? stopMic() : void startMic())}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white shadow-xs transition ${
                  micActive ? "bg-destructive" : "bg-primary hover:opacity-95"
                }`}
              >
                {micActive ? (
                  <>
                    <MicOff className="h-3.5 w-3.5" /> Stop Mic
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5" /> Start Mic Coach
                  </>
                )}
              </button>
            </div>
          </div>

          {micError && (
            <div className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
              {micError}
            </div>
          )}

          {/* Scale Notes Selector */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {activeScale.map((step, i) => {
              const active = i === targetIdx;
              return (
                <button
                  key={step.note + step.label}
                  type="button"
                  onClick={() => {
                    setTargetIdx(i);
                    playNote(step.note, { durationSec: 0.9 });
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? "border-accent bg-accent text-accent-foreground shadow-xs"
                      : "border-border bg-background text-foreground hover:border-accent/40"
                  }`}
                >
                  <Volume2 className="h-3 w-3 opacity-75" />
                  <span>{step.label}</span>
                  <span className="font-mono text-[10px] opacity-75">{step.note}</span>
                </button>
              );
            })}
          </div>

          {/* Live Pitch Canvas + Telemetry */}
          <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_280px]">
            <div className="overflow-hidden rounded-2xl border border-border bg-background p-3">
              <div className="mb-1 flex items-center justify-between px-2 text-[11px] font-medium text-muted-foreground">
                <span>-50¢ Flat</span>
                <span className="font-semibold text-foreground">
                  Target: {currentTarget.label} ({currentTarget.note})
                </span>
                <span>+50¢ Sharp</span>
              </div>
              <canvas ref={canvasRef} width={640} height={180} className="h-44 w-full" />
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-background p-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-card p-3">
                  <div className="text-[11px] text-muted-foreground">Detected</div>
                  <div className="mt-0.5 font-display text-2xl font-bold text-primary">
                    {detectedNote}
                  </div>
                  <div className="font-mono text-[11px] text-muted-foreground">
                    {detectedHz ? `${detectedHz} Hz` : "—"}
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-card p-3">
                  <div className="text-[11px] text-muted-foreground">Accuracy</div>
                  <div className="mt-0.5 font-display text-2xl font-bold text-accent">
                    {sessionAccuracy !== null ? `${sessionAccuracy}%` : "--"}
                  </div>
                  <div className="font-mono text-[11px] text-muted-foreground">
                    {targetCentsDiff !== null
                      ? `${targetCentsDiff > 0 ? "+" : ""}${targetCentsDiff}¢`
                      : "Target ±15¢"}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-3 text-xs text-muted-foreground">
                {coachingTip}
              </div>

              <button
                type="button"
                disabled={!user || practiceMutation.isPending}
                onClick={saveVocalSession}
                className="w-full rounded-full bg-accent py-2 text-xs font-semibold text-accent-foreground transition hover:opacity-95 disabled:opacity-50"
              >
                {user ? "Save Vocal Warmup Session" : "Sign in to save session"}
              </button>
            </div>
          </div>
        </section>

        {/* Course Catalog */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ACADEMY_COURSES.map((c) => {
            const prog = progressMap.get(`${c.courseSlug}:${c.lessonSlug}`);
            const pct = Number(prog?.progress_pct ?? 0);
            const completed = prog?.status === "completed";

            return (
              <div
                key={c.courseSlug}
                className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-xs transition hover:border-accent/40 hover:shadow-md"
              >
                <div className="relative h-40 w-full overflow-hidden bg-zinc-800">
                  <CourseCoverImage course={c} />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
                    <PlayCircle className="h-14 w-14 text-white drop-shadow-md" />
                  </div>
                  <div className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                    {c.level}
                  </div>
                  {completed && (
                    <div className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-semibold text-white">
                      <CheckCircle2 className="h-3 w-3" /> Completed
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="font-semibold text-foreground">{c.title}</div>
                    <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                      <span>{c.lessons} lessons</span>
                      {prog?.pitch_accuracy_pct !== null &&
                        prog?.pitch_accuracy_pct !== undefined && (
                          <span className="inline-flex items-center gap-1 font-medium text-accent">
                            <Mic className="h-3 w-3" /> {prog.pitch_accuracy_pct}% pitch
                          </span>
                        )}
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>{prog?.practice_sessions ?? 0} sessions</span>
                      <span className="font-mono font-semibold text-accent">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-accent transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      disabled={practiceMutation.isPending}
                      onClick={() =>
                        practiceMutation.mutate({
                          courseSlug: c.courseSlug,
                          lessonSlug: c.lessonSlug,
                          progressPct: Math.min(100, pct + 25),
                          pitchAccuracyPct:
                            c.courseSlug === "vocal-technique" ? sessionAccuracy : null,
                        })
                      }
                      className="mt-2 w-full rounded-full border border-border bg-background py-1.5 text-xs font-semibold transition hover:border-accent/40 hover:text-accent disabled:opacity-50"
                    >
                      {pct >= 100 ? "Practice Again" : "Log Practice (+25%)"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
