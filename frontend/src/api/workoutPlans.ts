import { apiClient } from './client';
import type { WorkoutPlan, WorkoutPlanInput } from '../types/workoutPlans';

const WORKOUT_PLANS_URL = '/workout-plans';

export async function listWorkoutPlans(): Promise<WorkoutPlan[]> {
  const response = await apiClient.get<WorkoutPlan[]>(WORKOUT_PLANS_URL);
  return response.data;
}

export async function getWorkoutPlan(planId: string): Promise<WorkoutPlan> {
  const response = await apiClient.get<WorkoutPlan>(`${WORKOUT_PLANS_URL}/${planId}`);
  return response.data;
}

export async function createWorkoutPlan(data: WorkoutPlanInput): Promise<WorkoutPlan> {
  const response = await apiClient.post<WorkoutPlan>(WORKOUT_PLANS_URL, data);
  return response.data;
}

export async function updateWorkoutPlan(planId: string, data: WorkoutPlanInput): Promise<WorkoutPlan> {
  const response = await apiClient.put<WorkoutPlan>(`${WORKOUT_PLANS_URL}/${planId}`, data);
  return response.data;
}

export async function deleteWorkoutPlan(planId: string): Promise<void> {
  await apiClient.delete(`${WORKOUT_PLANS_URL}/${planId}`);
}
