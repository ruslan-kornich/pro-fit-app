const ACHIEVEMENT_EMOJI: Record<string, string> = {
  workouts: '🏅',
  week_streak: '🔥',
  push_ups: '💪',
  push_up_record: '🚀',
  squats: '🦵',
  core_reps: '⚡',
  volume_kg: '🏋️',
  balanced_week: '🎯',
};

export function achievementEmoji(key: string): string {
  return ACHIEVEMENT_EMOJI[key] ?? '🏆';
}
