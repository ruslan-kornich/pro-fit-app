import { apiClient } from './client';
import type {
  Exercise,
  ExerciseInput,
  LastExerciseResult,
  PastWorkoutInput,
  SetInput,
  Workout,
  WorkoutSummary,
  WorkoutUpdateInput,
} from '../types/workouts';
import type { WorkoutProgress, WorkoutRewards } from '../types/workoutProgress';

const WORKOUTS_URL = '/workouts';

export async function listExercises(): Promise<Exercise[]> {
  const response = await apiClient.get<Exercise[]>(`${WORKOUTS_URL}/exercises`);
  return response.data;
}

export async function createExercise(data: ExerciseInput): Promise<Exercise> {
  const response = await apiClient.post<Exercise>(`${WORKOUTS_URL}/exercises`, data);
  return response.data;
}

export async function getLastExerciseResult(exerciseId: string): Promise<LastExerciseResult | null> {
  const response = await apiClient.get<LastExerciseResult | null>(`${WORKOUTS_URL}/exercises/${exerciseId}/last`);
  return response.data;
}

export async function startWorkout(exerciseIds: string[] = []): Promise<Workout> {
  const response = await apiClient.post<Workout>(`${WORKOUTS_URL}/start`, { exercise_ids: exerciseIds });
  return response.data;
}

export async function getWorkoutProgress(): Promise<WorkoutProgress> {
  const response = await apiClient.get<WorkoutProgress>(`${WORKOUTS_URL}/progress`);
  return response.data;
}

export async function getWorkoutRewards(workoutId: string): Promise<WorkoutRewards> {
  const response = await apiClient.get<WorkoutRewards>(`${WORKOUTS_URL}/${workoutId}/rewards`);
  return response.data;
}

export async function getActiveWorkout(): Promise<Workout | null> {
  const response = await apiClient.get<Workout | null>(`${WORKOUTS_URL}/active`);
  return response.data;
}

export async function listWorkouts(params?: { start_date?: string; end_date?: string }): Promise<WorkoutSummary[]> {
  const response = await apiClient.get<{ workouts: WorkoutSummary[] }>(WORKOUTS_URL, { params });
  return response.data.workouts;
}

export async function getWorkout(workoutId: string): Promise<Workout> {
  const response = await apiClient.get<Workout>(`${WORKOUTS_URL}/${workoutId}`);
  return response.data;
}

export async function updateWorkout(workoutId: string, data: WorkoutUpdateInput): Promise<Workout> {
  const response = await apiClient.patch<Workout>(`${WORKOUTS_URL}/${workoutId}`, data);
  return response.data;
}

export async function deleteWorkout(workoutId: string): Promise<void> {
  await apiClient.delete(`${WORKOUTS_URL}/${workoutId}`);
}

export async function finishWorkout(workoutId: string): Promise<Workout> {
  const response = await apiClient.post<Workout>(`${WORKOUTS_URL}/${workoutId}/finish`);
  return response.data;
}

export async function pauseWorkout(workoutId: string): Promise<Workout> {
  const response = await apiClient.post<Workout>(`${WORKOUTS_URL}/${workoutId}/pause`);
  return response.data;
}

export async function resumeWorkout(workoutId: string): Promise<Workout> {
  const response = await apiClient.post<Workout>(`${WORKOUTS_URL}/${workoutId}/resume`);
  return response.data;
}

export async function finishExercise(workoutExerciseId: string): Promise<Workout> {
  const response = await apiClient.post<Workout>(
    `${WORKOUTS_URL}/exercises-in-workout/${workoutExerciseId}/finish`
  );
  return response.data;
}

export async function finishSet(setId: string, data: SetInput): Promise<Workout> {
  const response = await apiClient.post<Workout>(`${WORKOUTS_URL}/sets/${setId}/finish`, data);
  return response.data;
}

export async function recalculateWorkoutCalories(workoutId: string): Promise<Workout> {
  const response = await apiClient.post<Workout>(`${WORKOUTS_URL}/${workoutId}/recalculate-calories`);
  return response.data;
}

export async function createPastWorkout(data: PastWorkoutInput): Promise<Workout> {
  const response = await apiClient.post<Workout>(WORKOUTS_URL, data);
  return response.data;
}

export async function addWorkoutExercise(workoutId: string, exerciseId: string): Promise<Workout> {
  const response = await apiClient.post<Workout>(`${WORKOUTS_URL}/${workoutId}/exercises`, {
    exercise_id: exerciseId,
  });
  return response.data;
}

export async function removeWorkoutExercise(workoutId: string, workoutExerciseId: string): Promise<Workout> {
  const response = await apiClient.delete<Workout>(`${WORKOUTS_URL}/${workoutId}/exercises/${workoutExerciseId}`);
  return response.data;
}

export async function addSet(workoutExerciseId: string, data: SetInput): Promise<Workout> {
  const response = await apiClient.post<Workout>(
    `${WORKOUTS_URL}/exercises-in-workout/${workoutExerciseId}/sets`,
    data
  );
  return response.data;
}

export async function updateSet(setId: string, data: SetInput): Promise<Workout> {
  const response = await apiClient.patch<Workout>(`${WORKOUTS_URL}/sets/${setId}`, data);
  return response.data;
}

export async function deleteSet(setId: string): Promise<Workout> {
  const response = await apiClient.delete<Workout>(`${WORKOUTS_URL}/sets/${setId}`);
  return response.data;
}
