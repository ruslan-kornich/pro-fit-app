import { useEffect, useRef } from 'react';
import { useActiveWorkout } from '../ActiveWorkoutContext';
import { useElapsedSeconds } from '../useElapsedSeconds';
import { findSet, isSetResting, isSetRunning } from '../workoutPhase';
import { playRestSignal } from './restSignal';
import { useWakeLock } from './useWakeLock';

/** Signals the end of rest and keeps the screen awake on every page while a workout timer runs. */
export default function WorkoutTimerEffects() {
  const { activeWorkout, restTargetSeconds } = useActiveWorkout();
  const restingSet = findSet(activeWorkout, isSetResting)?.workoutSet ?? null;
  const runningSet = findSet(activeWorkout, isSetRunning)?.workoutSet ?? null;
  const pausedAt = activeWorkout?.paused_at ?? null;
  const restSeconds = useElapsedSeconds(
    restingSet?.rest_started_at ?? null,
    restingSet?.rest_paused_seconds,
    pausedAt
  );
  const pendingSignalSetIdRef = useRef<string | null>(null);
  const restingSetId = restingSet?.id ?? null;
  const isRestOver = restSeconds >= restTargetSeconds;

  useWakeLock(Boolean(restingSet ?? runningSet) && !pausedAt);

  useEffect(() => {
    if (!restingSetId || !isRestOver) {
      pendingSignalSetIdRef.current = restingSetId;
    } else if (pendingSignalSetIdRef.current === restingSetId) {
      pendingSignalSetIdRef.current = null;
      playRestSignal();
    }
  }, [restingSetId, isRestOver]);

  return null;
}
