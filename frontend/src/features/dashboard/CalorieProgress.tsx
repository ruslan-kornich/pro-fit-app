import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import CapsuleBars from '../../components/motion/CapsuleBars';
import Crossfade from '../../components/motion/Crossfade';
import Odometer from '../../components/motion/Odometer';
import SegmentedControl from '../../components/SegmentedControl';
import type { FoodEntry } from '../../types/food';
import type { DailyStatsSummary } from '../../types/statistics';
import { cn } from '../../utils/cn';
import { dateLocale } from '../workouts/formatters';
import { buildHourBars, buildWeekBars } from './dailyBars';

type CaloriePeriod = 'day' | 'week';

interface CalorieProgressProps {
  consumed: number;
  goal: number;
  entries: FoodEntry[];
  weekDays: DailyStatsSummary[];
  isToday: boolean;
}

export default function CalorieProgress({ consumed, goal, entries, weekDays, isToday }: CalorieProgressProps) {
  const { t, i18n } = useTranslation('dashboard');
  const { t: tCommon } = useTranslation('common');
  const [period, setPeriod] = useState<CaloriePeriod>('day');
  const isWeek = period === 'week';

  const bars = useMemo(
    () =>
      isWeek
        ? buildWeekBars(weekDays, goal, dateLocale(i18n.language))
        : buildHourBars(entries, isToday),
    [isWeek, weekDays, goal, i18n.language, entries, isToday]
  );

  const loggedDays = weekDays.filter((day) => day.entries_count > 0);
  const weekAverage = loggedDays.reduce((total, day) => total + day.calories, 0) / Math.max(loggedDays.length, 1);
  const daysInGoal = loggedDays.filter((day) => day.calories <= (day.goal ?? goal)).length;
  const difference = Math.round(goal - consumed);

  const dayStatus =
    difference > 0
      ? { text: t('calories.left', { amount: difference }), className: 'bg-primary-50 text-primary-700' }
      : difference === 0
        ? { text: t('calories.reached'), className: 'bg-accent-50 text-accent-700' }
        : { text: t('calories.over', { amount: -difference }), className: 'bg-red-50 text-red-700' };
  const status = isWeek
    ? { text: t('calories.daysInGoal', { days: daysInGoal }), className: 'bg-accent-50 text-accent-700' }
    : dayStatus;

  return (
    <section className="rounded-[26px] bg-white p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <Crossfade stateKey={period} className="pt-2 text-sm font-medium text-surface-500">
          {t(isWeek ? 'calories.average' : 'calories.eaten')}
        </Crossfade>
        <SegmentedControl
          size="sm"
          ariaLabel={t('period.label')}
          value={period}
          onChange={setPeriod}
          segments={[
            { value: 'day', label: t('period.day') },
            { value: 'week', label: t('period.week') },
          ]}
        />
      </div>

      <p className="mt-1 flex items-baseline gap-2">
        <Odometer value={isWeek ? weekAverage : consumed} className="text-[52px] font-bold tracking-[-0.03em]" />
        <span className="text-lg font-medium text-surface-500">{tCommon('units.kcal')}</span>
      </p>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <span className={cn('rounded-full px-3 py-1 font-semibold transition-colors duration-300', status.className)}>
          <Crossfade stateKey={status.text}>{status.text}</Crossfade>
        </span>
        <span className="text-surface-500">{t('calories.goal', { goal })}</span>
      </div>

      <div className="mt-1">
        <CapsuleBars bars={bars} unit={tCommon('units.kcal')} goal={isWeek ? goal : null} />
      </div>
    </section>
  );
}
