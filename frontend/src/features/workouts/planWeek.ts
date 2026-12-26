import type { WorkoutPlan } from '../../types/workoutPlans';

function currentWeekStart(): Date {
  const weekStart = new Date();
  const daysSinceMonday = (weekStart.getDay() + 6) % 7;
  weekStart.setDate(weekStart.getDate() - daysSinceMonday);
  weekStart.setHours(0, 0, 0, 0);
  return weekStart;
}

export function isPlanDoneThisWeek(plan: WorkoutPlan): boolean {
  return plan.last_completed_at !== null && new Date(plan.last_completed_at) >= currentWeekStart();
}
