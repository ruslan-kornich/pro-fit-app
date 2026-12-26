import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { startWorkout } from '../../api/workouts';
import type { WorkoutStartInput } from '../../types/workouts';
import { toast } from '../../utils/toast';
import { useActiveWorkout } from './ActiveWorkoutContext';
import { getActiveWorkoutIdFromConflict } from './apiErrors';

/** Starts a workout, or opens the one that is already running. */
export function useStartWorkout() {
  const { t } = useTranslation('workouts');
  const navigate = useNavigate();
  const { activeWorkout, syncWorkout } = useActiveWorkout();
  const [starting, setStarting] = useState(false);

  const start = useCallback(
    async (startInput: WorkoutStartInput = {}) => {
      if (activeWorkout) {
        navigate(`/workouts/${activeWorkout.id}`);
        return;
      }
      setStarting(true);
      try {
        const workout = await startWorkout(startInput);
        syncWorkout(workout);
        navigate(`/workouts/${workout.id}`);
      } catch (error) {
        const existingWorkoutId = getActiveWorkoutIdFromConflict(error);
        if (existingWorkoutId) {
          navigate(`/workouts/${existingWorkoutId}`);
        } else {
          toast.error(t('errors.generic'));
        }
      } finally {
        setStarting(false);
      }
    },
    [activeWorkout, navigate, syncWorkout, t]
  );

  return { start, starting, activeWorkout };
}
