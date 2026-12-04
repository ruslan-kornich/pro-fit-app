import { isAxiosError } from 'axios';

export function getErrorStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined;
}

export function getActiveWorkoutIdFromConflict(error: unknown): string | null {
  if (!isAxiosError(error) || error.response?.status !== 409) {
    return null;
  }
  const detail = error.response.data?.detail as { code?: string; workout_id?: string | null } | undefined;
  return detail?.code === 'active_workout_exists' ? detail.workout_id ?? null : null;
}
