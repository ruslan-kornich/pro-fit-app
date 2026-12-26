export type WorkoutStatus = 'in_progress' | 'completed';
export type CaloriesSource = 'ai' | 'estimate';
export type MuscleGroup = 'chest' | 'back' | 'legs' | 'shoulders' | 'arms' | 'core' | 'full_body';

export interface Exercise {
  id: string;
  name: string;
  muscle_group: MuscleGroup | null;
  is_custom: boolean;
  last_used_at: string | null;
}

export interface ExerciseInput {
  name: string;
  muscle_group?: MuscleGroup | null;
}

export interface WorkoutSet {
  id: string;
  position: number;
  reps: number | null;
  weight_kg: number | null;
  started_at: string | null;
  finished_at: string | null;
  paused_seconds: number;
  duration_seconds: number | null;
  rest_started_at: string | null;
  rest_finished_at: string | null;
  rest_paused_seconds: number;
  rest_seconds: number | null;
}

export interface WorkoutExercise {
  id: string;
  position: number;
  finished_at: string | null;
  exercise: Exercise;
  sets: WorkoutSet[];
  total_sets: number;
  total_reps: number;
}

export interface WorkoutStartInput {
  exercise_ids?: string[];
  plan_id?: string;
}

export interface WorkoutSummary {
  id: string;
  plan_id: string | null;
  plan_name: string | null;
  status: WorkoutStatus;
  started_at: string;
  finished_at: string | null;
  paused_at: string | null;
  paused_seconds: number;
  note: string | null;
  calories_burned: number | null;
  calories_source: CaloriesSource | null;
  duration_seconds: number | null;
  exercises_count: number;
  sets_count: number;
  total_reps: number;
}

export interface Workout extends WorkoutSummary {
  exercises: WorkoutExercise[];
}

export interface LastExerciseResult {
  workout_id: string;
  workout_started_at: string;
  sets: WorkoutSet[];
}

export interface SetInput {
  reps?: number | null;
  weight_kg?: number | null;
}

export interface PastWorkoutSetInput {
  reps: number;
  weight_kg?: number | null;
}

export interface PastWorkoutInput {
  started_at: string;
  finished_at: string;
  note?: string | null;
  exercises: { exercise_id: string; sets: PastWorkoutSetInput[] }[];
}

export interface WorkoutUpdateInput {
  started_at?: string;
  finished_at?: string;
  note?: string | null;
}
