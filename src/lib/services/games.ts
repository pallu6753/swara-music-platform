import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type GameScoreRow = Database["public"]["Tables"]["game_scores"]["Row"];
export type GameLeaderboardRow = Database["public"]["Views"]["game_leaderboard"]["Row"];

export type GameType =
  | "pitch_sniper"
  | "lyric_blitz"
  | "guess_the_song"
  | "piano_tiles"
  | "rhythm_battle"
  | "album_puzzle"
  | "beat_tap";

export type GameDifficulty = "easy" | "medium" | "hard" | "expert";

export async function submitGameScore(input: {
  userId: string;
  gameType: GameType;
  score: number;
  xpEarned: number;
  difficulty?: GameDifficulty;
  completionStatus?: "completed" | "abandoned" | "timed_out";
  durationSeconds?: number;
}): Promise<GameScoreRow> {
  const { data, error } = await supabase
    .from("game_scores")
    .insert({
      user_id: input.userId,
      game_type: input.gameType,
      score: Math.max(0, Math.round(input.score)),
      xp_earned: Math.max(0, Math.round(input.xpEarned)),
      difficulty: input.difficulty ?? "medium",
      completion_status: input.completionStatus ?? "completed",
      duration_seconds: input.durationSeconds ?? null,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function listUserGameScores(userId: string, limit = 15): Promise<GameScoreRow[]> {
  const { data, error } = await supabase
    .from("game_scores")
    .select("*")
    .eq("user_id", userId)
    .order("submitted_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data ?? [];
}

export async function fetchGameLeaderboard(
  gameType: GameType,
  difficulty: GameDifficulty = "medium",
  limit = 10,
): Promise<GameLeaderboardRow[]> {
  const { data, error } = await supabase
    .from("game_leaderboard")
    .select("*")
    .eq("game_type", gameType)
    .eq("difficulty", difficulty)
    .order("rank", { ascending: true })
    .limit(limit);

  if (error) throw error;
  return data ?? [];
}
