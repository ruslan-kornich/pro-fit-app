import { useEffect, useState } from 'react';
import { getStatistics } from '../api/statistics';
import type { DailyStatsSummary } from '../types/statistics';
import { addDays, fromDateKey, toDateKey } from '../utils/dates';

export const STREAK_WINDOW_DAYS = 30;

export function useDailyRange(endDateKey: string): DailyStatsSummary[] {
  const [days, setDays] = useState<DailyStatsSummary[]>([]);

  useEffect(() => {
    let isCurrent = true;
    const startDate = addDays(fromDateKey(endDateKey), 1 - STREAK_WINDOW_DAYS);
    getStatistics({ start_date: toDateKey(startDate), end_date: endDateKey })
      .then((statistics) => isCurrent && setDays(statistics.daily_stats))
      .catch(() => isCurrent && setDays([]));
    return () => {
      isCurrent = false;
    };
  }, [endDateKey]);

  return days;
}
