import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import Card from '../components/Card';
import Loading from '../components/Loading';
import { DumbbellIcon, HouseTrainingIcon, JournalIcon, PlusIcon } from '../components/icons';
import Odometer from '../components/motion/Odometer';
import SettingsLink from '../components/SettingsLink';
import { getWorkoutProgress, listWorkouts } from '../api/workouts';
import { dateLocale } from '../features/workouts/formatters';
import LevelCard from '../features/workouts/progress/LevelCard';
import { useDurationLabel } from '../features/workouts/useDurationLabel';
import { useStartWorkout } from '../features/workouts/useStartWorkout';
import type { WorkoutProgress } from '../types/workoutProgress';
import type { WorkoutSummary } from '../types/workouts';

const WEEK_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;

export default function WorkoutsPage() {
  const { t, i18n } = useTranslation('workouts');
  const { t: tCommon } = useTranslation('common');
  const navigate = useNavigate();
  const durationLabel = useDurationLabel();
  const { start, starting, activeWorkout } = useStartWorkout();
  const [progress, setProgress] = useState<WorkoutProgress | null>(null);
  const [workouts, setWorkouts] = useState<WorkoutSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const loadWorkouts = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      setWorkouts(await listWorkouts());
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkouts();
    getWorkoutProgress()
      .then(setProgress)
      .catch(() => setProgress(null));
  }, [loadWorkouts]);

  const weekSummary = useMemo(() => {
    const weekStart = Date.now() - WEEK_MILLISECONDS;
    const weekWorkouts = workouts.filter(
      (workout) => workout.status === 'completed' && new Date(workout.started_at).getTime() >= weekStart
    );
    return {
      count: weekWorkouts.length,
      seconds: weekWorkouts.reduce((total, workout) => total + (workout.duration_seconds ?? 0), 0),
      calories: weekWorkouts.reduce((total, workout) => total + (workout.calories_burned ?? 0), 0),
    };
  }, [workouts]);

  const locale = dateLocale(i18n.language);

  return (
    <div className="p-4 space-y-4 animate-fade-in">
      <header className="flex justify-between items-center pt-1">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 tracking-tight">{t('title')}</h1>
          <p className="text-surface-400 text-sm font-medium">{t('subtitle')}</p>
        </div>
        <SettingsLink />
      </header>

      {progress && <LevelCard progress={progress} onClick={() => navigate('/workouts/progress')} />}

      <Button className="w-full" size="lg" onClick={() => start()} loading={starting}>
        {activeWorkout ? t('continue') : t('start')}
      </Button>

      <Button variant="outline" className="w-full" onClick={() => navigate('/workouts/plans')}>
        <JournalIcon className="h-6 w-6 text-primary-600" />
        {t('plans.title')}
      </Button>

      <Button variant="outline" className="w-full" onClick={() => navigate('/workouts/home')}>
        <HouseTrainingIcon className="h-6 w-6 text-primary-600" />
        {t('home.title')}
      </Button>

      <Card>
        <p className="font-bold text-surface-900 mb-3">{t('week.title')}</p>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <Odometer value={weekSummary.count} className="whitespace-nowrap text-lg font-bold text-surface-900" />
            <p className="text-xs text-surface-400">{t('week.workouts')}</p>
          </div>
          <div>
            <p className="whitespace-nowrap text-lg font-bold text-surface-900">{durationLabel(weekSummary.seconds)}</p>
            <p className="text-xs text-surface-400">{t('week.time')}</p>
          </div>
          <div>
            <Odometer value={weekSummary.calories} className="whitespace-nowrap text-lg font-bold text-surface-900" />
            <p className="text-xs text-surface-400">{t('week.calories')}</p>
          </div>
        </div>
      </Card>

      {loading && (
        <div className="flex justify-center py-8">
          <Loading size="lg" />
        </div>
      )}

      {!loading && loadFailed && (
        <div className="text-center py-6">
          <p className="text-red-500 mb-3 font-medium">{t('errors.generic')}</p>
          <button onClick={loadWorkouts} className="text-primary-600 font-semibold">
            {tCommon('buttons.retry')}
          </button>
        </div>
      )}

      {!loading && !loadFailed && workouts.length === 0 && (
        <p className="text-center text-surface-400 py-6">{t('empty')}</p>
      )}

      {!loading && !loadFailed && (
        <div className="space-y-3">
          {workouts.map((workout) => (
            <Card key={workout.id} onClick={() => navigate(`/workouts/${workout.id}`)}>
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-surface-100 text-surface-700">
                  <DumbbellIcon />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-surface-900 first-letter:uppercase">
                    {new Date(workout.started_at).toLocaleDateString(locale, {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                    })}
                  </p>
                  {workout.plan_name && (
                    <p className="truncate text-sm font-medium text-surface-600">{workout.plan_name}</p>
                  )}
                  <p className="text-sm text-surface-400">
                    {t('listItemSummary', { exercises: workout.exercises_count, sets: workout.sets_count })}
                  </p>
                </div>
                <div className="text-right text-sm">
                  {workout.status === 'in_progress' ? (
                    <span className="font-semibold text-primary-600">{t('detail.inProgress')}</span>
                  ) : (
                    <>
                      <p className="font-semibold text-surface-800">
                        {durationLabel(workout.duration_seconds ?? 0)}
                      </p>
                      {workout.calories_burned !== null && (
                        <p className="text-surface-400">
                          {t(workout.calories_source === 'estimate' ? 'caloriesApprox' : 'caloriesValue', {
                            calories: workout.calories_burned,
                          })}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="text-center pt-2">
        <Link to="/workouts/new" className="inline-flex min-h-[44px] items-center gap-1.5 text-primary-600 font-semibold text-sm">
          <PlusIcon className="h-4 w-4" />
          {t('addPast')}
        </Link>
      </div>
    </div>
  );
}
