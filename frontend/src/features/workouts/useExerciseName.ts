import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { Exercise } from '../../types/workouts';

export function useExerciseName(): (exercise: Pick<Exercise, 'name' | 'is_custom'>) => string {
  const { t } = useTranslation('workouts');
  return useCallback(
    (exercise: Pick<Exercise, 'name' | 'is_custom'>) =>
      exercise.is_custom
        ? exercise.name
        : t(`catalog.${exercise.name}`, { defaultValue: exercise.name.replace(/_/g, ' ') }),
    [t]
  );
}
