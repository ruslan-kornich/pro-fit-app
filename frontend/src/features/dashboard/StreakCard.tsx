import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import * as m from 'motion/react-m';
import { CheckIcon, ChevronIcon, FlameObject } from '../../components/icons';
import { SETTLE_SPRING } from '../../components/motion/springs';
import ProgressBar from '../../components/ProgressBar';
import type { DailyStatsSummary } from '../../types/statistics';
import type { WorkoutProgress } from '../../types/workoutProgress';
import { cn } from '../../utils/cn';
import { fromDateKey } from '../../utils/dates';
import { dateLocale } from '../workouts/formatters';
import { countStreakDays } from './dailyBars';

interface StreakCardProps {
  days: DailyStatsSummary[];
  workoutProgress: WorkoutProgress | null;
}

export default function StreakCard({ days, workoutProgress }: StreakCardProps) {
  const { t, i18n } = useTranslation('dashboard');
  const streakDays = countStreakDays(days);
  const weekDays = days.slice(-7);

  return (
    <section className="rounded-[26px] bg-gradient-primary p-5 text-white shadow-card">
      <div className="flex items-center gap-3">
        <m.span
          className={cn('shrink-0 origin-bottom', streakDays === 0 && 'opacity-40 grayscale')}
          initial={{ scale: 0.4, rotate: -14 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 14 }}
        >
          <FlameObject className="h-12 w-12" />
        </m.span>
        <div>
          <h2 className="text-xl font-bold leading-tight">
            {streakDays > 0 ? t('streak.days', { count: streakDays }) : t('streak.empty')}
          </h2>
          <p className="text-[13px] text-white/85">{t('streak.hint')}</p>
        </div>
      </div>

      <ol className="mt-5 flex justify-between">
        {weekDays.map((day, index) => {
          const isLogged = day.entries_count > 0;
          const isToday = index === weekDays.length - 1;
          return (
            <li key={day.date} className="flex flex-col items-center gap-1.5">
              <span
                className={cn(
                  'relative flex h-9 w-9 items-center justify-center rounded-full bg-white/20',
                  isToday && !isLogged && 'bg-transparent shadow-[inset_0_0_0_2px_#FFFFFF]'
                )}
              >
                {isLogged && (
                  <m.span
                    className="absolute inset-0 flex items-center justify-center rounded-full bg-white text-primary-600"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ ...SETTLE_SPRING, delay: 0.1 + index * 0.05 }}
                  >
                    <CheckIcon className="h-5 w-5" />
                  </m.span>
                )}
              </span>
              <span className={cn('text-[11px]', isToday ? 'font-bold text-white' : 'text-white/85')}>
                {fromDateKey(day.date).toLocaleDateString(dateLocale(i18n.language), { weekday: 'short' })}
              </span>
            </li>
          );
        })}
      </ol>

      {workoutProgress && (
        <Link to="/workouts" className="mt-4 block rounded-[14px] bg-white/15 p-3.5">
          <span className="mb-2.5 flex items-center justify-between gap-2 text-sm">
            <span className="font-medium text-white">{t('streak.workouts')}</span>
            <span className="flex items-center gap-1 font-bold">
              {t('streak.workoutsOf', {
                done: workoutProgress.week_workouts,
                goal: workoutProgress.weekly_goal,
              })}
              <ChevronIcon className="h-3.5 w-3.5 text-white/50" />
            </span>
          </span>
          <ProgressBar
            value={workoutProgress.week_workouts}
            max={workoutProgress.weekly_goal}
            trackClassName="bg-white/20"
            fillClassName="bg-white"
          />
        </Link>
      )}
    </section>
  );
}
