import type { Workout, WorkoutExercise, WorkoutSet } from '../../types/workouts';

export interface LocatedSet {
  block: WorkoutExercise;
  workoutSet: WorkoutSet;
}

export function isSetRunning(workoutSet: WorkoutSet): boolean {
  return Boolean(workoutSet.started_at) && !workoutSet.finished_at;
}

export function isSetResting(workoutSet: WorkoutSet): boolean {
  return Boolean(workoutSet.rest_started_at) && !workoutSet.rest_finished_at;
}

export function findSet(
  workout: Workout | null,
  matches: (workoutSet: WorkoutSet) => boolean
): LocatedSet | null {
  if (workout?.status !== 'in_progress') {
    return null;
  }
  for (const block of workout.exercises) {
    const workoutSet = block.sets.find(matches);
    if (workoutSet) {
      return { block, workoutSet };
    }
  }
  return null;
}

/** The next exercise still to do, looking after the current one first. */
export function findNextExercise(workout: Workout, currentBlockId: string): WorkoutExercise | undefined {
  const currentIndex = workout.exercises.findIndex((block) => block.id === currentBlockId);
  const upcoming = [...workout.exercises.slice(currentIndex + 1), ...workout.exercises.slice(0, currentIndex)];
  return upcoming.find((block) => !block.finished_at);
}
