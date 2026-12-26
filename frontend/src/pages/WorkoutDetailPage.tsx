import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import Card from '../components/Card';
import { CheckIcon, ChevronIcon, PauseIcon, PlayIcon, PlusIcon } from '../components/icons';
import Loading from '../components/Loading';
import { useConfirm } from '../components/ConfirmDialog';
import {
  addWorkoutExercise,
  deleteWorkout,
  finishWorkout,
  getWorkout,
  pauseWorkout,
  recalculateWorkoutCalories,
  removeWorkoutExercise,
  resumeWorkout,
  updateWorkout,
} from '../api/workouts';
import WorkoutRewardsCard from '../features/workouts/progress/WorkoutRewardsCard';
import ExercisePickerModal from '../features/workouts/ExercisePickerModal';
import { useActiveWorkout } from '../features/workouts/ActiveWorkoutContext';
import { getErrorStatus } from '../features/workouts/apiErrors';
import {
  dateLocale,
  formatClock,
  localInputToIso,
  secondsSince,
  toLocalDateTimeInputValue,
} from '../features/workouts/formatters';
import { useDurationLabel } from '../features/workouts/useDurationLabel';
import { useElapsedSeconds } from '../features/workouts/useElapsedSeconds';
import { useExerciseName } from '../features/workouts/useExerciseName';
import { findSet, isSetResting, isSetRunning } from '../features/workouts/workoutPhase';
import { cn } from '../utils/cn';
import { toast } from '../utils/toast';
import type { Exercise, Workout } from '../types/workouts';

const ABANDONED_AFTER_SECONDS = 12 * 60 * 60;

export default function WorkoutDetailPage() {
  const { workoutId = '' } = useParams<{ workoutId: string }>();
  const { t, i18n } = useTranslation('workouts');
  const confirm = useConfirm();
  const navigate = useNavigate();
  const exerciseName = useExerciseName();
  const durationLabel = useDurationLabel();
  const { syncWorkout, forgetWorkout } = useActiveWorkout();
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [startedDraft, setStartedDraft] = useState('');
  const [finishedDraft, setFinishedDraft] = useState('');

  const isActive = workout?.status === 'in_progress';
  const elapsedSeconds = useElapsedSeconds(
    isActive && workout ? workout.started_at : null,
    workout?.paused_seconds,
    workout?.paused_at
  );
  const isPaused = Boolean(workout?.paused_at);
  const runningSetId = findSet(workout, isSetRunning)?.workoutSet.id;
  const restingSetId = findSet(workout, isSetResting)?.workoutSet.id;

  const applyWorkout = useCallback(
    (updated: Workout) => {
      setWorkout(updated);
      setNoteDraft(updated.note ?? '');
      setStartedDraft(toLocalDateTimeInputValue(updated.started_at));
      setFinishedDraft(updated.finished_at ? toLocalDateTimeInputValue(updated.finished_at) : '');
      syncWorkout(updated);
    },
    [syncWorkout]
  );

  useEffect(() => {
    setLoading(true);
    getWorkout(workoutId)
      .then(applyWorkout)
      .catch((error) => {
        if (getErrorStatus(error) === 404) {
          setNotFound(true);
        } else {
          toast.error(t('errors.generic'));
        }
      })
      .finally(() => setLoading(false));
  }, [workoutId, applyWorkout, t]);

  const runAction = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch {
      toast.error(t('errors.generic'));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (skipConfirm = false) => {
    if (
      !skipConfirm &&
      !(await confirm({
        title: t('detail.deleteDialog.title'),
        message: t('detail.deleteDialog.message'),
        confirmLabel: t('detail.deleteDialog.confirm'),
      }))
    ) {
      return;
    }
    await runAction(async () => {
      await deleteWorkout(workoutId);
      forgetWorkout(workoutId);
      navigate('/workouts', { replace: true });
    });
  };

  const handleTogglePause = () =>
    runAction(async () => applyWorkout(await (isPaused ? resumeWorkout(workoutId) : pauseWorkout(workoutId))));

  const handleFinish = async () => {
    const unrecorded = findSet(workout, (workoutSet) => workoutSet.reps === null);
    if (unrecorded) {
      toast.error(t('detail.unrecordedSet'));
      navigate(`/workouts/${workoutId}/exercises/${unrecorded.block.id}`);
      return;
    }
    setBusy(true);
    try {
      applyWorkout(await finishWorkout(workoutId));
    } catch (error) {
      if (getErrorStatus(error) === 422) {
        setBusy(false);
        const confirmed = await confirm({
          title: t('detail.emptyWorkoutDialog.title'),
          message: t('detail.emptyWorkoutDialog.message'),
          confirmLabel: t('detail.emptyWorkoutDialog.confirm'),
        });
        if (confirmed) {
          await handleDelete(true);
          return;
        }
      } else {
        toast.error(t('errors.generic'));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSelectExercise = async (exercise: Exercise) => {
    setPickerOpen(false);
    await runAction(async () => {
      const updated = await addWorkoutExercise(workoutId, exercise.id);
      applyWorkout(updated);
      const addedBlock = updated.exercises[updated.exercises.length - 1];
      navigate(`/workouts/${workoutId}/exercises/${addedBlock.id}`);
    });
  };

  const handleRemoveBlock = async (workoutExerciseId: string, hasSets: boolean) => {
    if (
      hasSets &&
      !(await confirm({
        title: t('detail.removeExerciseDialog.title'),
        message: t('detail.removeExerciseDialog.message'),
        confirmLabel: t('detail.removeExerciseDialog.confirm'),
      }))
    ) {
      return;
    }
    await runAction(async () => applyWorkout(await removeWorkoutExercise(workoutId, workoutExerciseId)));
  };

  const handleSaveTimes = () =>
    runAction(async () => {
      if (!startedDraft || !finishedDraft || new Date(finishedDraft) <= new Date(startedDraft)) {
        toast.error(t('past.invalidTime'));
        return;
      }
      applyWorkout(
        await updateWorkout(workoutId, {
          started_at: localInputToIso(startedDraft),
          finished_at: localInputToIso(finishedDraft),
        })
      );
    });

  const handleSaveNote = () => {
    if (!workout || noteDraft === (workout.note ?? '')) {
      return;
    }
    runAction(async () => applyWorkout(await updateWorkout(workoutId, { note: noteDraft.trim() || null })));
  };

  const handleRecalculate = () =>
    runAction(async () => applyWorkout(await recalculateWorkoutCalories(workoutId)));

  if (loading) {
    return (
      <div className="p-4 flex justify-center items-center h-full">
        <Loading size="lg" />
      </div>
    );
  }

  if (notFound || !workout) {
    return (
      <div className="p-4 text-center space-y-3">
        <p className="text-surface-500">{t('errors.notFound')}</p>
        <Link to="/workouts" className="text-primary-600 font-semibold">
          {t('detail.back')}
        </Link>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4 animate-fade-in">
      <header className="pt-1 space-y-1">
        <Link to="/workouts" className="-ml-1 inline-flex min-h-[40px] items-center gap-1 text-sm text-primary-600 font-semibold">
          <ChevronIcon className="h-4 w-4 rotate-180" />
          {t('detail.back')}
        </Link>
        <h1 className="text-2xl font-bold text-surface-900 tracking-tight first-letter:uppercase">
          {new Date(workout.started_at).toLocaleDateString(dateLocale(i18n.language), {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
        </h1>
        {workout.plan_name && <p className="text-sm font-semibold text-surface-600">{workout.plan_name}</p>}
        <p className="text-sm text-surface-400">
          {t('detail.totals', {
            exercises: workout.exercises_count,
            sets: workout.sets_count,
            reps: workout.total_reps,
          })}
        </p>
      </header>

      {!isActive && <WorkoutRewardsCard workout={workout} />}

      {isActive && (
        <Card className={cn('flex items-center justify-between gap-3 p-5', isPaused && 'bg-surface-200')}>
          <div>
            <p className={cn('text-sm font-semibold', isPaused ? 'text-surface-600' : 'text-primary-600')}>
              {t(isPaused ? 'timer.paused' : 'detail.inProgress')}
            </p>
            <p className={cn('mt-1 text-[44px] font-bold leading-none tracking-[-0.04em]', isPaused && 'text-surface-600')}>
              {formatClock(elapsedSeconds)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleTogglePause}
            disabled={busy}
            aria-label={t(isPaused ? 'timer.resume' : 'timer.pause')}
            className={cn(
              'flex h-14 w-14 shrink-0 items-center justify-center rounded-full transition-colors active:scale-95',
              isPaused ? 'bg-surface-900 text-white' : 'bg-primary-50 text-primary-700'
            )}
          >
            {isPaused ? <PlayIcon className="h-6 w-6" /> : <PauseIcon className="h-6 w-6" />}
          </button>
        </Card>
      )}

      {isActive && secondsSince(workout.started_at) > ABANDONED_AFTER_SECONDS && (
        <Card className="bg-amber-50 border-amber-200 space-y-3">
          <p className="text-sm text-amber-800">{t('detail.abandoned')}</p>
          <div className="flex gap-2">
            <Button size="sm" onClick={handleFinish} disabled={busy}>
              {t('detail.finish')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => handleDelete()} disabled={busy}>
              {t('detail.delete')}
            </Button>
          </div>
        </Card>
      )}

      <div className="space-y-3">
        {workout.exercises.length === 0 && (
          <p className="text-center text-surface-400 py-4">{t('detail.noExercises')}</p>
        )}
        {workout.exercises.map((block) => {
          const heaviestSet = block.sets
            .filter((workoutSet) => workoutSet.reps !== null && workoutSet.weight_kg !== null)
            .sort((first, second) => (second.weight_kg ?? 0) - (first.weight_kg ?? 0))[0];
          let activityLabel: string | null = null;
          if (block.sets.some((workoutSet) => workoutSet.id === runningSetId)) {
            activityLabel = t('activeBar.set');
          } else if (block.sets.some((workoutSet) => workoutSet.id === restingSetId)) {
            activityLabel = t('timer.rest');
          }
          return (
            <Card key={block.id} onClick={() => navigate(`/workouts/${workoutId}/exercises/${block.id}`)}>
              <div className="flex justify-between items-center gap-3">
                <div>
                  <p className="flex items-center gap-1.5 font-semibold text-surface-900">
                    {exerciseName(block.exercise)}
                    {isActive && block.finished_at && (
                      <CheckIcon
                        role="img"
                        aria-hidden={false}
                        aria-label={t('timer.exerciseDone')}
                        className="h-4 w-4 shrink-0 text-emerald-600"
                      />
                    )}
                  </p>
                  {activityLabel && <p className="text-sm font-semibold text-primary-600">{activityLabel}</p>}
                  <p className="text-sm text-surface-400">
                    {t('detail.blockSummary', { sets: block.total_sets, reps: block.total_reps })}
                    {heaviestSet && ` · ${heaviestSet.weight_kg} × ${heaviestSet.reps}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={(event) => {
                      event.stopPropagation();
                      handleRemoveBlock(block.id, block.sets.length > 0);
                    }}
                    aria-label="remove"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-surface-400 hover:bg-red-50 hover:text-red-600 text-xl leading-none"
                  >
                    ×
                  </button>
                  <ChevronIcon className="h-4 w-4 text-surface-300" />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Button variant="outline" className="w-full" onClick={() => setPickerOpen(true)} disabled={busy}>
        <PlusIcon className="h-5 w-5" />
        {t('detail.addExercise')}
      </Button>

      {isActive && (
        <Button className="w-full" size="lg" onClick={handleFinish} loading={busy}>
          {t('detail.finish')}
        </Button>
      )}

      {!isActive && (
        <>
          <Card className="space-y-2">
            <p className="text-sm font-semibold text-surface-500">{t('detail.calories')}</p>
            <div className="flex items-center justify-between">
              <p className="text-2xl font-bold text-surface-900">
                {workout.calories_burned === null
                  ? '—'
                  : t(workout.calories_source === 'estimate' ? 'caloriesApprox' : 'caloriesValue', {
                      calories: workout.calories_burned,
                    })}
              </p>
              <Button size="sm" variant="secondary" onClick={handleRecalculate} disabled={busy}>
                {t('detail.recalculate')}
              </Button>
            </div>
            <p className="text-xs text-surface-400">
              {t('detail.caloriesHint')} · {durationLabel(workout.duration_seconds ?? 0)}
            </p>
          </Card>

          <Card className="space-y-3">
            <label className="block text-sm text-surface-500">
              {t('detail.startedAt')}
              <input
                type="datetime-local"
                value={startedDraft}
                onChange={(event) => setStartedDraft(event.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-input border border-surface-200 bg-surface-50 text-surface-900"
              />
            </label>
            <label className="block text-sm text-surface-500">
              {t('detail.finishedAt')}
              <input
                type="datetime-local"
                value={finishedDraft}
                onChange={(event) => setFinishedDraft(event.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-input border border-surface-200 bg-surface-50 text-surface-900"
              />
            </label>
            <Button size="sm" variant="secondary" onClick={handleSaveTimes} disabled={busy}>
              {t('detail.saveTimes')}
            </Button>
          </Card>
        </>
      )}

      <Card>
        <label className="block text-sm text-surface-500">
          {t('detail.note')}
          <textarea
            value={noteDraft}
            onChange={(event) => setNoteDraft(event.target.value)}
            onBlur={handleSaveNote}
            maxLength={500}
            rows={2}
            placeholder={t('detail.notePlaceholder')}
            className="mt-1 w-full px-3 py-2 rounded-input border border-surface-200 bg-surface-50 text-surface-900"
          />
        </label>
      </Card>

      <button onClick={() => handleDelete()} disabled={busy} className="w-full text-center text-sm text-red-600 font-semibold py-3">
        {t('detail.delete')}
      </button>

      <ExercisePickerModal isOpen={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={handleSelectExercise} />
    </div>
  );
}
