import type { Exercise } from './workouts';

export interface WorkoutPlan {
  id: string;
  name: string;
  exercises: Exercise[];
  last_completed_at: string | null;
}

export interface WorkoutPlanInput {
  name: string;
  exercise_ids: string[];
}
