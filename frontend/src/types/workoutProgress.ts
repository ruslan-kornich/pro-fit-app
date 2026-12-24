import type { MuscleGroup } from './workouts';

export interface LevelProgress {
  level: number;
  experience: number;
  level_experience: number;
  next_level_experience: number;
}

export interface MuscleGroupProgress extends LevelProgress {
  muscle_group: MuscleGroup;
}

export interface Achievement {
  key: string;
  value: number;
  tier: number;
  tiers_count: number;
  next_target: number | null;
}

export interface WorkoutProgress {
  overall: LevelProgress;
  muscle_groups: MuscleGroupProgress[];
  achievements: Achievement[];
  week_streak: number;
  week_workouts: number;
  weekly_goal: number;
}

export interface WorkoutRewards {
  experience: number;
  previous_level: number;
  level: number;
  unlocked_achievements: { key: string; tier: number; target: number }[];
}
