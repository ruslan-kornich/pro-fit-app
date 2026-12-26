import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import Card from '../components/Card';
import { ChevronIcon, PlusIcon } from '../components/icons';
import Loading from '../components/Loading';
import { useConfirm } from '../components/ConfirmDialog';
import {
  addSet,
  deleteSet,
  finishExercise,
  finishSet,
  getLastExerciseResult,
  getWorkout,
  pauseWorkout,
  resumeWorkout,
  updateSet,
} from '../api/workouts';
import { useActiveWorkout } from '../features/workouts/ActiveWorkoutContext';
import { EXERCISE_ANIMATIONS } from '../features/workouts/animation/exerciseAnimations';
import {
  formatShortClock,
  parseRepsInput,
  parseWeightInput,
} from '../features/workouts/formatters';
import ExerciseTimerPanel from '../features/workouts/timer/ExerciseTimerPanel';
import SetResultEditor, { type SetResultDraft } from '../features/workouts/timer/SetResultEditor';
import { unlockRestSignal } from '../features/workouts/timer/restSignal';
import { useExerciseName } from '../features/workouts/useExerciseName';
import { findNextExercise, findSet, isSetResting, isSetRunning } from '../features/workouts/workoutPhase';
import { toast } from '../utils/toast';
import type { LastExerciseResult, Workout, WorkoutSet } from '../types/workouts';

const RESULT_SAVE_DELAY_MILLISECONDS = 500;

const ExerciseAnimation = lazy(() => import('../features/workouts/animation/ExerciseAnimation'));

function describeSet(workoutSet: Pick<WorkoutSet, 'reps' | 'weight_kg'>): string {
  return workoutSet.weight_kg !== null ? `${workoutSet.weight_kg} × ${workoutSet.reps}` : `${workoutSet.reps}`;
}

export default function WorkoutExercisePage() {
  const { workoutExerciseId } = useParams<{ workoutExerciseId: string }>();
  return <WorkoutExerciseContent key={workoutExerciseId} />;
}

function WorkoutExerciseContent() {
  const { workoutId = '', workoutExerciseId = '' } = useParams<{ workoutId: string; workoutExerciseId: string }>();
  const { t } = useTranslation('workouts');
  const confirm = useConfirm();
  const exerciseName = useExerciseName();
  const navigate = useNavigate();
  const { syncWorkout, restTargetSeconds, setRestTargetSeconds } = useActiveWorkout();
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [lastResult, setLastResult] = useState<LastExerciseResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [repsInput, setRepsInput] = useState('');
  const [weightInput, setWeightInput] = useState('');
  const [editingSetId, setEditingSetId] = useState<string | null>(null);
  const [manualEntryOpen, setManualEntryOpen] = useState(false);

  const block = workout?.exercises.find((item) => item.id === workoutExerciseId) ?? null;
  const runningElsewhere = findSet(workout, isSetRunning);
  const runningSet = runningElsewhere?.block.id === workoutExerciseId ? runningElsewhere.workoutSet : null;
  const restingSet = block?.sets.find(isSetResting) ?? null;
  const isActiveWorkout = workout?.status === 'in_progress';
  const exerciseId = block?.exercise.id;

  const applyWorkout = useCallback(
    (updated: Workout) => {
      setWorkout(updated);
      syncWorkout(updated);
    },
    [syncWorkout]
  );

  const requestQueueRef = useRef<Promise<unknown>>(Promise.resolve());
  const resultDraftRef = useRef<SetResultDraft | null>(null);
  const resultTimerRef = useRef<number>();

  /** Requests run one after another, so an older response never overwrites a newer workout. */
  const enqueue = useCallback(
    (action: () => Promise<Workout>): Promise<Workout> => {
      const request = requestQueueRef.current.then(async () => {
        const updated = await action();
        applyWorkout(updated);
        return updated;
      });
      requestQueueRef.current = request.catch(() => undefined);
      return request;
    },
    [applyWorkout]
  );

  /** Sends the edited result; returns false and keeps the draft when it is not valid yet. */
  const saveResultDraft = useCallback((): boolean => {
    window.clearTimeout(resultTimerRef.current);
    const draft = resultDraftRef.current;
    if (!draft) {
      return true;
    }
    const reps = parseRepsInput(draft.reps);
    const weight = parseWeightInput(draft.weight);
    if (reps === undefined || weight === undefined) {
      return false;
    }
    resultDraftRef.current = null;
    enqueue(() => updateSet(draft.setId, { reps, weight_kg: weight })).catch(() => toast.error(t('errors.generic')));
    return true;
  }, [enqueue, t]);

  const saveResultDraftRef = useRef(saveResultDraft);
  saveResultDraftRef.current = saveResultDraft;

  useEffect(() => () => void saveResultDraftRef.current(), []);

  const handleResultChange = (draft: SetResultDraft) => {
    resultDraftRef.current = draft;
    window.clearTimeout(resultTimerRef.current);
    resultTimerRef.current = window.setTimeout(saveResultDraft, RESULT_SAVE_DELAY_MILLISECONDS);
  };

  useEffect(() => {
    setLoading(true);
    getWorkout(workoutId)
      .then(applyWorkout)
      .catch(() => toast.error(t('errors.generic')))
      .finally(() => setLoading(false));
  }, [workoutId, applyWorkout, t]);

  useEffect(() => {
    if (!exerciseId) {
      return;
    }
    getLastExerciseResult(exerciseId)
      .then((result) => {
        setLastResult(result);
        const lastWeight = result?.sets[result.sets.length - 1]?.weight_kg;
        if (lastWeight !== null && lastWeight !== undefined) {
          setWeightInput((current) => current || String(lastWeight));
        }
      })
      .catch(() => setLastResult(null));
  }, [exerciseId]);

  const readInputs = (): { reps: number; weight_kg: number | null } | null => {
    const reps = parseRepsInput(repsInput);
    if (reps === undefined) {
      toast.error(t('exercise.invalidReps'));
      return null;
    }
    const weight = parseWeightInput(weightInput);
    if (weight === undefined) {
      toast.error(t('exercise.invalidWeight'));
      return null;
    }
    return { reps, weight_kg: weight };
  };

  const runAction = async (action: () => Promise<Workout>, onSuccess?: (updated: Workout) => void) => {
    setBusy(true);
    try {
      const updated = await enqueue(action);
      onSuccess?.(updated);
    } catch {
      toast.error(t('errors.generic'));
    } finally {
      setBusy(false);
    }
  };

  const resetEntry = () => {
    setRepsInput('');
    setEditingSetId(null);
    setManualEntryOpen(false);
  };

  const confirmRestingResult = (): boolean => {
    if (!restingSet) {
      return true;
    }
    const isResultMissing = !resultDraftRef.current && restingSet.reps === null;
    if (isResultMissing || !saveResultDraft()) {
      toast.error(t('timer.invalidResult'));
      return false;
    }
    return true;
  };

  const handleStartSet = () => {
    if (confirmRestingResult()) {
      runAction(() => addSet(workoutExerciseId, {}), resetEntry);
    }
  };

  const handleFinishSet = () => {
    if (!runningSet || !block) {
      return;
    }
    unlockRestSignal();
    const recordedSets = block.sets.filter((workoutSet) => workoutSet.reps !== null);
    const expectedResult = recordedSets[recordedSets.length - 1] ?? lastResult?.sets[0];
    runAction(() =>
      finishSet(runningSet.id, {
        reps: expectedResult?.reps ?? null,
        weight_kg: expectedResult?.weight_kg ?? null,
      })
    );
  };

  const handleFinishExercise = () => {
    if (!confirmRestingResult()) {
      return;
    }
    runAction(
      () => finishExercise(workoutExerciseId),
      (updated) => {
        const nextExercise = findNextExercise(updated, workoutExerciseId);
        navigate(nextExercise ? `/workouts/${workoutId}/exercises/${nextExercise.id}` : `/workouts/${workoutId}`, {
          replace: true,
        });
      }
    );
  };

  const handleAddManualSet = () => {
    const values = readInputs();
    if (values) {
      runAction(() => addSet(workoutExerciseId, values), resetEntry);
    }
  };

  const handleSaveEdit = () => {
    const values = readInputs();
    if (values && editingSetId) {
      runAction(() => updateSet(editingSetId, values), resetEntry);
    }
  };

  const handleStartEdit = (workoutSet: WorkoutSet) => {
    if (workoutSet.id === restingSet?.id) {
      return;
    }
    setEditingSetId(workoutSet.id);
    setRepsInput(workoutSet.reps !== null ? String(workoutSet.reps) : '');
    setWeightInput(workoutSet.weight_kg !== null ? String(workoutSet.weight_kg) : '');
  };

  const handleDeleteSet = async (setId: string) => {
    const confirmed = await confirm({
      title: t('exercise.deleteSetDialog.title'),
      message: t('exercise.deleteSetDialog.message'),
    });
    if (confirmed) {
      if (resultDraftRef.current?.setId === setId) {
        resultDraftRef.current = null;
      }
      runAction(() => deleteSet(setId), resetEntry);
    }
  };

  if (loading) {
    return (
      <div className="p-4 flex justify-center items-center h-full">
        <Loading size="lg" />
      </div>
    );
  }

  if (!workout || !block) {
    return (
      <div className="p-4 text-center">
        <Link to={`/workouts/${workoutId}`} className="inline-flex items-center gap-1 text-primary-600 font-semibold">
          <ChevronIcon className="h-4 w-4 rotate-180" />
          {t('exercise.back')}
        </Link>
      </div>
    );
  }

  const finishedSets = block.sets.filter((workoutSet) => !isSetRunning(workoutSet));
  const animation = block.exercise.is_custom ? undefined : EXERCISE_ANIMATIONS[block.exercise.name];
  const showEntryForm = Boolean(editingSetId) || manualEntryOpen || !isActiveWorkout;

  const entryForm = (
    <div className="grid grid-cols-2 gap-3">
      <label className="text-sm text-surface-500">
        {t('exercise.reps')}
        <input
          inputMode="numeric"
          value={repsInput}
          onChange={(event) => setRepsInput(event.target.value)}
          className="mt-1 w-full px-3 py-3 rounded-input border border-surface-200 bg-white text-lg text-surface-900"
        />
      </label>
      <label className="text-sm text-surface-500">
        {t('exercise.weight')}
        <input
          inputMode="decimal"
          value={weightInput}
          onChange={(event) => setWeightInput(event.target.value)}
          className="mt-1 w-full px-3 py-3 rounded-input border border-surface-200 bg-white text-lg text-surface-900"
        />
      </label>
    </div>
  );

  return (
    <div className="p-4 space-y-4 animate-fade-in">
      <header className="pt-1 space-y-1">
        <Link to={`/workouts/${workoutId}`} className="-ml-1 inline-flex min-h-[40px] items-center gap-1 text-sm text-primary-600 font-semibold">
          <ChevronIcon className="h-4 w-4 rotate-180" />
          {t('exercise.back')}
        </Link>
        <h1 className="text-2xl font-bold text-surface-900 tracking-tight">{exerciseName(block.exercise)}</h1>
        {lastResult && lastResult.sets.length > 0 && (
          <p className="text-sm text-surface-400">
            {t('exercise.lastTime', { sets: lastResult.sets.map(describeSet).join(', ') })}
          </p>
        )}
      </header>

      {isActiveWorkout && runningElsewhere && !runningSet && (
        <Card className="space-y-3">
          <p className="text-surface-600">
            {t('timer.runningElsewhere', { exercise: exerciseName(runningElsewhere.block.exercise) })}
          </p>
          <Button
            className="w-full"
            onClick={() => navigate(`/workouts/${workoutId}/exercises/${runningElsewhere.block.id}`, { replace: true })}
          >
            {t('timer.goToSet')}
          </Button>
        </Card>
      )}

      {isActiveWorkout && (!runningElsewhere || runningSet) && (
        <ExerciseTimerPanel
          setNumber={finishedSets.length + 1}
          runningSet={runningSet}
          restingSet={restingSet}
          pausedAt={workout.paused_at}
          restTargetSeconds={restTargetSeconds}
          isExerciseFinished={Boolean(block.finished_at)}
          canFinishExercise={finishedSets.length > 0 && !block.finished_at}
          busy={busy}
          resultEditor={
            restingSet && (
              <SetResultEditor key={restingSet.id} workoutSet={restingSet} onChange={handleResultChange} />
            )
          }
          onRestTargetChange={setRestTargetSeconds}
          onStartSet={handleStartSet}
          onFinishSet={handleFinishSet}
          onFinishExercise={handleFinishExercise}
          onPause={() => runAction(() => pauseWorkout(workoutId))}
          onResume={() => runAction(() => resumeWorkout(workoutId))}
        />
      )}

      {animation && (
        <Suspense fallback={<div className="h-80 rounded-card bg-surface-100" />}>
          <ExerciseAnimation definition={animation} />
        </Suspense>
      )}

      <Card className="space-y-2">
        {finishedSets.length === 0 && (
          <p className="text-surface-400 text-center py-2">{t('exercise.noSets')}</p>
        )}
        {finishedSets.map((workoutSet, index) => (
          <div
            key={workoutSet.id}
            className={`flex items-center justify-between py-2 border-b border-surface-100 last:border-0 ${
              editingSetId === workoutSet.id ? 'bg-primary-50 -mx-2 px-2 rounded-[10px]' : ''
            }`}
          >
            <button onClick={() => handleStartEdit(workoutSet)} className="flex-1 text-left">
              <span className="text-surface-400 mr-3">{index + 1}.</span>
              {workoutSet.reps === null ? (
                <span className="font-semibold text-amber-700">{t('timer.enterReps')}</span>
              ) : (
                <span className="font-semibold text-surface-900">{describeSet(workoutSet)}</span>
              )}
              {workoutSet.duration_seconds !== null && (
                <span className="text-surface-500 text-sm ml-3">{formatShortClock(workoutSet.duration_seconds)}</span>
              )}
              {workoutSet.rest_seconds !== null && (
                <span className="text-accent-700 text-sm ml-3">
                  {t('timer.restAfterSet', { time: formatShortClock(workoutSet.rest_seconds) })}
                </span>
              )}
            </button>
            <button
              onClick={() => handleDeleteSet(workoutSet.id)}
              aria-label="delete"
              className="flex h-10 w-10 items-center justify-center rounded-full text-surface-400 hover:bg-red-50 hover:text-red-600 text-xl leading-none"
            >
              ×
            </button>
          </div>
        ))}
        <p className="text-sm text-surface-400 pt-1">
          {t('exercise.totals', { sets: block.total_sets, reps: block.total_reps })}
        </p>
      </Card>

      {showEntryForm && entryForm}

      {editingSetId && (
        <div className="flex gap-2">
          <Button className="flex-1" onClick={handleSaveEdit} loading={busy}>
            {t('exercise.save')}
          </Button>
          <Button className="flex-1" variant="ghost" onClick={resetEntry}>
            {t('exercise.cancel')}
          </Button>
        </div>
      )}

      {!editingSetId && (manualEntryOpen || !isActiveWorkout) && (
        <Button className="w-full" onClick={handleAddManualSet} loading={busy}>
          <PlusIcon className="h-5 w-5" />
          {t('exercise.addSet')}
        </Button>
      )}

      {!runningSet && !restingSet && !editingSetId && isActiveWorkout && !manualEntryOpen && (
        <button onClick={() => setManualEntryOpen(true)} className="w-full min-h-[44px] text-center text-sm text-primary-600 font-semibold">
          {t('exercise.addWithoutTimer')}
        </button>
      )}
    </div>
  );
}
