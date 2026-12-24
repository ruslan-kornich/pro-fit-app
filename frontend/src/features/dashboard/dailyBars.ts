import type { FoodEntry } from '../../types/food';
import type { DailyStatsSummary } from '../../types/statistics';
import type { CapsuleBar } from '../../components/motion/CapsuleBars';
import { fromDateKey } from '../../utils/dates';

const BUCKET_START_HOURS = [0, 9, 11, 13, 15, 17, 20];
const BUCKET_LABELS = ['8:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00'];

function bucketIndexForHour(hour: number): number {
  return BUCKET_START_HOURS.filter((startHour) => hour >= startHour).length - 1;
}

export function buildHourBars(entries: FoodEntry[], isToday: boolean): CapsuleBar[] {
  const totals = BUCKET_START_HOURS.map(() => 0);
  entries.forEach((entry) => {
    totals[bucketIndexForHour(new Date(entry.created_at).getHours())] += entry.calories;
  });
  const currentIndex = isToday ? bucketIndexForHour(new Date().getHours()) : -1;
  return totals.map((value, index) => ({
    label: BUCKET_LABELS[index],
    value,
    isCurrent: index === currentIndex,
  }));
}

export function buildWeekBars(weekDays: DailyStatsSummary[], calorieGoal: number, locale: string): CapsuleBar[] {
  return weekDays.map((day, index) => ({
    label: fromDateKey(day.date).toLocaleDateString(locale, { weekday: 'short' }),
    value: day.calories,
    isCurrent: index === weekDays.length - 1,
    isOver: day.calories > (day.goal ?? calorieGoal),
  }));
}

export function countStreakDays(days: DailyStatsSummary[]): number {
  const loggedDays = days.map((day) => day.entries_count > 0);
  if (loggedDays.length > 0 && !loggedDays[loggedDays.length - 1]) {
    loggedDays.pop();
  }
  const lastGapIndex = loggedDays.lastIndexOf(false);
  return loggedDays.length - 1 - lastGapIndex;
}
