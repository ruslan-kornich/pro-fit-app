import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getFoodEntries } from '../api/food';
import { getWorkoutProgress } from '../api/workouts';
import CalendarModal from '../components/Calendar/CalendarModal';
import { CalendarIcon, ChevronIcon } from '../components/icons';
import Loading from '../components/Loading';
import SettingsLink from '../components/SettingsLink';
import { useDateContext } from '../context/DateContext';
import { useAuth } from '../features/auth/AuthContext';
import CalorieProgress from '../features/dashboard/CalorieProgress';
import MacroPocket from '../features/dashboard/MacroPocket';
import QuickActions from '../features/dashboard/QuickActions';
import StreakCard from '../features/dashboard/StreakCard';
import { dateLocale } from '../features/workouts/formatters';
import { useDailyRange } from '../hooks/useDailyRange';
import { useDailyStats } from '../hooks/useDailyStats';
import { useDaysWithEntries } from '../hooks/useDaysWithEntries';
import type { FoodEntry } from '../types/food';
import type { WorkoutProgress } from '../types/workoutProgress';
import { toDateKey } from '../utils/dates';

const DEFAULT_CALORIE_GOAL = 2000;
const MAX_DAY_ENTRIES = 100;

function greetingKey(hour: number): string {
  if (hour < 5) return 'greetings.night';
  if (hour < 12) return 'greetings.morning';
  if (hour < 18) return 'greetings.day';
  return 'greetings.evening';
}

export default function DashboardPage() {
  const { t, i18n } = useTranslation('dashboard');
  const { user } = useAuth();
  const { selectedDate, setSelectedDate, isToday, displayDate } = useDateContext();
  const { stats, loading: statsLoading } = useDailyStats(selectedDate ?? undefined);
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [workoutProgress, setWorkoutProgress] = useState<WorkoutProgress | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const displayDateKey = toDateKey(displayDate);
  const recentDays = useDailyRange(displayDateKey);
  const { daysWithEntries } = useDaysWithEntries(displayDate.getFullYear(), displayDate.getMonth());

  useEffect(() => {
    let isCurrent = true;
    getFoodEntries({ start_date: displayDateKey, end_date: displayDateKey, page_size: MAX_DAY_ENTRIES })
      .then((response) => isCurrent && setEntries(response.entries))
      .catch(() => isCurrent && setEntries([]));
    return () => {
      isCurrent = false;
    };
  }, [displayDateKey]);

  useEffect(() => {
    getWorkoutProgress()
      .then(setWorkoutProgress)
      .catch(() => setWorkoutProgress(null));
  }, []);

  const handleSelectDate = (date: Date) => {
    const dateKey = toDateKey(date);
    setSelectedDate(dateKey === toDateKey(new Date()) ? null : dateKey);
  };

  if (statsLoading && !stats) {
    return (
      <div className="p-4 flex justify-center items-center min-h-[60vh]">
        <Loading size="lg" />
      </div>
    );
  }

  const calorieGoal = user?.profile?.daily_calorie_norm || DEFAULT_CALORIE_GOAL;
  const userName = user?.profile?.name || t('defaultUser');
  const longDate = displayDate.toLocaleDateString(dateLocale(i18n.language), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="p-4 space-y-3 animate-fade-in">
      <header className="flex items-center gap-2 pb-1 pt-1">
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setCalendarOpen(true)}
            aria-label={`${t('chooseDate')}: ${longDate}`}
            className="-mt-2 flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-surface-500"
          >
            <CalendarIcon className="h-[18px] w-[18px] text-primary-600" />
            <span className="first-letter:uppercase inline-block">{longDate}</span>
            <ChevronIcon className="h-3 w-3 rotate-90" />
          </button>
          <h1 className="line-clamp-2 text-2xl font-bold leading-tight tracking-tight text-surface-900">
            {t(greetingKey(new Date().getHours()))}, {userName}
          </h1>
        </div>
        <SettingsLink />
      </header>

      {!isToday && (
        <button
          onClick={() => setSelectedDate(null)}
          className="flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-primary-600"
        >
          <ChevronIcon className="h-4 w-4 rotate-180" />
          {t('backToToday')}
        </button>
      )}

      {!user?.profile?.daily_calorie_norm && (
        <Link to="/profile" className="block rounded-[20px] bg-primary-100 p-4 text-sm text-primary-900">
          {t('profilePrompt')} <span className="font-bold underline underline-offset-2">{t('setupProfile')}</span>
        </Link>
      )}

      <CalorieProgress
        consumed={stats?.total_calories || 0}
        goal={calorieGoal}
        entries={entries}
        weekDays={recentDays.slice(-7)}
        isToday={isToday}
      />

      <QuickActions />

      <MacroPocket
        protein={stats?.total_protein || 0}
        fat={stats?.total_fat || 0}
        carbs={stats?.total_carbs || 0}
        lastEntry={entries[0] ?? null}
      />

      {isToday && recentDays.length > 0 && <StreakCard days={recentDays} workoutProgress={workoutProgress} />}

      <CalendarModal
        isOpen={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        selectedDate={displayDate}
        onSelectDate={handleSelectDate}
        daysWithEntries={daysWithEntries}
      />
    </div>
  );
}
