import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import Card from '../components/Card';
import Loading from '../components/Loading';
import SettingsLink from '../components/SettingsLink';
import { listWorkouts, startWorkout } from '../api/workouts';
import { useActiveWorkout } from '../features/workouts/ActiveWorkoutContext';
import { getActiveWorkoutIdFromConflict } from '../features/workouts/apiErrors';
import { dateLocale } from '../features/workouts/formatters';
import { useDurationLabel } from '../features/workouts/useDurationLabel';
import { toast } from '../utils/toast';
import type { WorkoutSummary } from '../types/workouts';

const WEEK_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;

export default function WorkoutsPage() {
  const { t, i18n } = useTranslation('workouts');
  const { t: tCommon } = useTranslation('common');
  const navigate = useNavigate();
  const durationLabel = useDurationLabel();
  const { activeWorkout, syncWorkout } = useActiveWorkout();
  const [workouts, setWorkouts] = useState<WorkoutSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [starting, setStarting] = useState(false);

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

  const handleStart = async () => {
    if (activeWorkout) {
      navigate(`/workouts/${activeWorkout.id}`);
      return;
    }
    setStarting(true);
    try {
      const workout = await startWorkout();
      syncWorkout(workout);
      navigate(`/workouts/${workout.id}`);
    } catch (error) {
      const existingWorkoutId = getActiveWorkoutIdFromConflict(error);
      if (existingWorkoutId) {
        navigate(`/workouts/${existingWorkoutId}`);
      } else {
        toast.error(t('errors.generic'));
      }
    } finally {
      setStarting(false);
    }
  };

  const locale = dateLocale(i18n.language);

  return (
    <div className="p-4 space-y-4 animate-fade-in">
      <header className="flex justify-between items-center pt-1">
        <div>
          <h1 className="text-xl font-bold text-surface-900 tracking-tight">{t('title')}</h1>
          <p className="text-surface-400 text-sm font-medium">{t('subtitle')}</p>
        </div>
        <SettingsLink />
      </header>

      <Button className="w-full" size="lg" onClick={handleStart} loading={starting}>
        {activeWorkout ? t('continue') : t('start')}
      </Button>

      <Card>
        <p className="text-xs font-semibold text-surface-400 uppercase tracking-wide mb-3">{t('week.title')}</p>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="text-xl font-bold text-surface-900">{weekSummary.count}</p>
            <p className="text-xs text-surface-400">{t('week.workouts')}</p>
          </div>
          <div>
            <p className="text-xl font-bold text-surface-900">{durationLabel(weekSummary.seconds)}</p>
            <p className="text-xs text-surface-400">{t('week.time')}</p>
          </div>
          <div>
            <p className="text-xl font-bold text-surface-900">{weekSummary.calories}</p>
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
              <div className="flex justify-between items-start gap-3">
                <div>
                  <p className="font-semibold text-surface-900 capitalize">
                    {new Date(workout.started_at).toLocaleDateString(locale, {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                    })}
                  </p>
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
        <Link to="/workouts/new" className="text-primary-600 font-semibold text-sm">
          ＋ {t('addPast')}
        </Link>
      </div>
    </div>
  );
}
