import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import Card from '../components/Card';
import Loading from '../components/Loading';
import { CheckIcon, ChevronIcon, PencilIcon, PlusIcon } from '../components/icons';
import { listWorkoutPlans } from '../api/workoutPlans';
import { isPlanDoneThisWeek } from '../features/workouts/planWeek';
import { useExerciseName } from '../features/workouts/useExerciseName';
import { useStartWorkout } from '../features/workouts/useStartWorkout';
import type { WorkoutPlan } from '../types/workoutPlans';

export default function WorkoutPlansPage() {
  const { t } = useTranslation('workouts');
  const { t: tCommon } = useTranslation('common');
  const navigate = useNavigate();
  const exerciseName = useExerciseName();
  const { start, starting, activeWorkout } = useStartWorkout();
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [startingPlanId, setStartingPlanId] = useState<string | null>(null);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      setPlans(await listWorkoutPlans());
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const handleStart = (planId: string) => {
    setStartingPlanId(planId);
    start({ plan_id: planId });
  };

  const donePlansCount = plans.filter(isPlanDoneThisWeek).length;
  const nextPlanId = plans.find((plan) => !isPlanDoneThisWeek(plan))?.id;

  return (
    <div className="p-4 space-y-4 animate-fade-in">
      <header className="pt-1 space-y-1">
        <Link to="/workouts" className="-ml-1 inline-flex min-h-[40px] items-center gap-1 text-sm text-primary-600 font-semibold">
          <ChevronIcon className="h-4 w-4 rotate-180" />
          {t('title')}
        </Link>
        <h1 className="text-2xl font-bold text-surface-900 tracking-tight">{t('plans.title')}</h1>
        <p className="text-surface-500 text-sm">
          {plans.length > 0 ? t('plans.weekProgress', { done: donePlansCount, total: plans.length }) : t('plans.subtitle')}
        </p>
      </header>

      {activeWorkout && (
        <Button className="w-full" size="lg" onClick={() => start()}>
          {t('continue')}
        </Button>
      )}

      {loading && (
        <div className="flex justify-center py-8">
          <Loading size="lg" />
        </div>
      )}

      {!loading && loadFailed && (
        <div className="text-center py-6">
          <p className="text-red-500 mb-3 font-medium">{t('errors.generic')}</p>
          <button onClick={loadPlans} className="text-primary-600 font-semibold">
            {tCommon('buttons.retry')}
          </button>
        </div>
      )}

      {!loading && !loadFailed && (
        <>
          {plans.length === 0 && <p className="text-center text-surface-500 py-6">{t('plans.empty')}</p>}

          {plans.map((plan) => (
            <Card key={plan.id} className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <h2 className="font-semibold text-surface-900 break-words">{plan.name}</h2>
                  {isPlanDoneThisWeek(plan) && (
                    <p className="flex items-center gap-1 text-sm font-semibold text-emerald-600">
                      <CheckIcon className="h-4 w-4 shrink-0" />
                      {t('plans.doneThisWeek')}
                    </p>
                  )}
                  <p className="mt-1 text-sm text-surface-500">{plan.exercises.map(exerciseName).join(' · ')}</p>
                </div>
                <Link
                  to={`/workouts/plans/${plan.id}`}
                  aria-label={t('plans.editNamed', { name: plan.name })}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-100 text-surface-700"
                >
                  <PencilIcon className="h-5 w-5" />
                </Link>
              </div>
              {!activeWorkout && (
                <Button
                  className="w-full"
                  variant={plan.id === nextPlanId ? 'primary' : 'secondary'}
                  onClick={() => handleStart(plan.id)}
                  loading={starting && startingPlanId === plan.id}
                  disabled={starting}
                >
                  {t('start')}
                </Button>
              )}
            </Card>
          ))}

          <Button variant="outline" className="w-full" onClick={() => navigate('/workouts/plans/new')}>
            <PlusIcon className="h-5 w-5" />
            {t('plans.create')}
          </Button>
        </>
      )}
    </div>
  );
}
