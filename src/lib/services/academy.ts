import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type AcademyProgressRow = Database["public"]["Tables"]["academy_progress"]["Row"];

export type AcademyCourseCatalogItem = {
  courseSlug: string;
  lessonSlug: string;
  title: string;
  lessons: number;
  level: string;
  hue: number;
  imageUrl: string;
  fallbackImageUrl: string;
};

export const ACADEMY_COURSES: AcademyCourseCatalogItem[] = [
  {
    courseSlug: "vocal-technique",
    lessonSlug: "sargam-pitch-precision",
    title: "Vocal Technique & Sargam",
    lessons: 18,
    level: "Intermediate",
    hue: 340,
    imageUrl: "/images/courses/vocal-technique.jpg",
    fallbackImageUrl:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=600&q=80",
  },
  {
    courseSlug: "guitar-beginners",
    lessonSlug: "open-chords-strumming",
    title: "Guitar for Beginners",
    lessons: 24,
    level: "Beginner",
    hue: 30,
    imageUrl: "/images/courses/guitar-beginners.jpg",
    fallbackImageUrl:
      "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=600&q=80",
  },
  {
    courseSlug: "piano-foundations",
    lessonSlug: "major-scales-voicings",
    title: "Piano Foundations",
    lessons: 32,
    level: "Beginner",
    hue: 220,
    imageUrl: "/images/courses/piano-foundations.jpg",
    fallbackImageUrl:
      "https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?auto=format&fit=crop&w=600&q=80",
  },
  {
    courseSlug: "music-theory-101",
    lessonSlug: "raga-scale-intervals",
    title: "Music Theory 101",
    lessons: 42,
    level: "Beginner",
    hue: 285,
    imageUrl: "/images/courses/music-theory.jpg",
    fallbackImageUrl:
      "https://images.unsplash.com/photo-1507838153414-b4b713384a76?auto=format&fit=crop&w=600&q=80",
  },
  {
    courseSlug: "music-production",
    lessonSlug: "arrangement-stems",
    title: "Music Production",
    lessons: 36,
    level: "Advanced",
    hue: 260,
    imageUrl: "/images/courses/music-production.jpg",
    fallbackImageUrl:
      "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=600&q=80",
  },
  {
    courseSlug: "tabla-basics",
    lessonSlug: "teen-taal-grooves",
    title: "Tabla Basics",
    lessons: 20,
    level: "Beginner",
    hue: 15,
    imageUrl: "/images/courses/tabla-basics.jpg",
    fallbackImageUrl:
      "https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?auto=format&fit=crop&w=600&q=80",
  },
  {
    courseSlug: "songwriting",
    lessonSlug: "hook-and-rhyme-craft",
    title: "Songwriting",
    lessons: 28,
    level: "Intermediate",
    hue: 195,
    imageUrl: "/images/courses/songwriting.jpg",
    fallbackImageUrl:
      "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=600&q=80",
  },
  {
    courseSlug: "sound-design",
    lessonSlug: "synth-harmonics",
    title: "Sound Design",
    lessons: 24,
    level: "Advanced",
    hue: 300,
    imageUrl: "/images/courses/sound-design.jpg",
    fallbackImageUrl:
      "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=600&q=80",
  },
];

export async function listAcademyProgress(userId: string): Promise<AcademyProgressRow[]> {
  const { data, error } = await supabase
    .from("academy_progress")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function recordAcademyPractice(input: {
  userId: string;
  courseSlug: string;
  lessonSlug: string;
  progressPct: number;
  pitchAccuracyPct?: number | null;
}): Promise<AcademyProgressRow> {
  const { data: existing } = await supabase
    .from("academy_progress")
    .select("*")
    .eq("user_id", input.userId)
    .eq("course_slug", input.courseSlug)
    .eq("lesson_slug", input.lessonSlug)
    .maybeSingle();

  const clampedPct = Math.max(0, Math.min(100, input.progressPct));
  const status = clampedPct >= 100 ? "completed" : clampedPct > 0 ? "in_progress" : "not_started";
  const sessions = (existing?.practice_sessions ?? 0) + 1;
  const bestPitch =
    input.pitchAccuracyPct !== undefined && input.pitchAccuracyPct !== null
      ? Math.max(existing?.best_pitch_accuracy_pct ?? 0, input.pitchAccuracyPct)
      : (existing?.best_pitch_accuracy_pct ?? null);
  const nowIso = new Date().toISOString();

  const { data, error } = await supabase
    .from("academy_progress")
    .upsert(
      {
        user_id: input.userId,
        course_slug: input.courseSlug,
        lesson_slug: input.lessonSlug,
        status,
        progress_pct: clampedPct,
        practice_sessions: sessions,
        pitch_accuracy_pct: input.pitchAccuracyPct ?? existing?.pitch_accuracy_pct ?? null,
        best_pitch_accuracy_pct: bestPitch,
        streak_days: (existing?.streak_days ?? 0) + (existing ? 0 : 1),
        last_practiced_at: nowIso,
        completed_at: status === "completed" ? (existing?.completed_at ?? nowIso) : null,
      },
      { onConflict: "user_id,course_slug,lesson_slug" },
    )
    .select()
    .single();

  if (error) throw error;
  return data;
}
