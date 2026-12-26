import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getActiveWorkout } from '../../api/workouts';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import type { Workout } from '../../types/workouts';

export const REST_TARGET_STEP_SECONDS = 15;
export const MIN_REST_TARGET_SECONDS = 15;
export const MAX_REST_TARGET_SECONDS = 600;
const DEFAULT_REST_TARGET_SECONDS = 90;

interface ActiveWorkoutContextValue {
  activeWorkout: Workout | null;
  restTargetSeconds: number;
  setRestTargetSeconds: (seconds: number) => void;
  refreshActiveWorkout: () => Promise<void>;
  syncWorkout: (workout: Workout) => void;
  forgetWorkout: (workoutId: string) => void;
}

const ActiveWorkoutContext = createContext<ActiveWorkoutContextValue | null>(null);

export function ActiveWorkoutProvider({ children }: { children: ReactNode }) {
  const [activeWorkout, setActiveWorkout] = useState<Workout | null>(null);
  const [restTargetSeconds, setRestTargetSeconds] = useLocalStorage('restTargetSeconds', DEFAULT_REST_TARGET_SECONDS);

  const refreshActiveWorkout = useCallback(async () => {
    try {
      setActiveWorkout(await getActiveWorkout());
    } catch {
      setActiveWorkout(null);
    }
  }, []);

  const syncWorkout = useCallback((workout: Workout) => {
    setActiveWorkout((current) => {
      if (workout.status === 'in_progress') {
        return workout;
      }
      return current?.id === workout.id ? null : current;
    });
  }, []);

  const forgetWorkout = useCallback((workoutId: string) => {
    setActiveWorkout((current) => (current?.id === workoutId ? null : current));
  }, []);

  useEffect(() => {
    refreshActiveWorkout();
  }, [refreshActiveWorkout]);

  const value = useMemo(
    () => ({
      activeWorkout,
      restTargetSeconds,
      setRestTargetSeconds,
      refreshActiveWorkout,
      syncWorkout,
      forgetWorkout,
    }),
    [activeWorkout, restTargetSeconds, setRestTargetSeconds, refreshActiveWorkout, syncWorkout, forgetWorkout]
  );

  return <ActiveWorkoutContext.Provider value={value}>{children}</ActiveWorkoutContext.Provider>;
}

export function useActiveWorkout(): ActiveWorkoutContextValue {
  const context = useContext(ActiveWorkoutContext);
  if (!context) {
    throw new Error('useActiveWorkout must be used inside ActiveWorkoutProvider');
  }
  return context;
}
