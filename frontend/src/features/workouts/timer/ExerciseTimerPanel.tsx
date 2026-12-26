import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import { CheckIcon, PauseIcon, PlayIcon } from '../../../components/icons';
import { cn } from '../../../utils/cn';
import type { WorkoutSet } from '../../../types/workouts';
import { MAX_REST_TARGET_SECONDS, MIN_REST_TARGET_SECONDS, REST_TARGET_STEP_SECONDS } from '../ActiveWorkoutContext';
import { formatShortClock } from '../formatters';
import { useElapsedSeconds } from '../useElapsedSeconds';
import PlateDial from './PlateDial';

const NOTCH_COUNT = 60;

type PanelPhase = 'ready' | 'working' | 'resting' | 'restOver' | 'paused';

const PANEL_CLASSES: Record<PanelPhase, string> = {
  ready: 'bg-white text-surface-900',
  working: 'bg-primary-600 text-white',
  resting: 'bg-accent-100 text-accent-900',
  restOver: 'bg-accent-700 text-white',
  paused: 'bg-surface-200 text-surface-700',
};

const MAIN_BUTTON_CLASSES: Record<PanelPhase, string> = {
  ready: '',
  working: 'bg-none bg-white text-primary-700 shadow-none hover:shadow-none',
  resting: 'bg-none bg-accent-700 shadow-none hover:shadow-none',
  restOver: 'bg-none bg-white text-accent-800 shadow-none hover:shadow-none',
  paused: 'bg-none bg-surface-900 shadow-none hover:shadow-none',
};

interface ExerciseTimerPanelProps {
  setNumber: number;
  runningSet: WorkoutSet | null;
  restingSet: WorkoutSet | null;
  pausedAt: string | null;
  restTargetSeconds: number;
  isExerciseFinished: boolean;
  canFinishExercise: boolean;
  busy: boolean;
  /** Reps and weight of the set just done, shown while resting. */
  resultEditor: ReactNode;
  onRestTargetChange: (seconds: number) => void;
  onStartSet: () => void;
  onFinishSet: () => void;
  onFinishExercise: () => void;
  onPause: () => void;
  onResume: () => void;
}

export default function ExerciseTimerPanel({
  setNumber,
  runningSet,
  restingSet,
  pausedAt,
  restTargetSeconds,
  isExerciseFinished,
  canFinishExercise,
  busy,
  resultEditor,
  onRestTargetChange,
  onStartSet,
  onFinishSet,
  onFinishExercise,
  onPause,
  onResume,
}: ExerciseTimerPanelProps) {
  const { t } = useTranslation('workouts');
  const workingSeconds = useElapsedSeconds(runningSet?.started_at ?? null, runningSet?.paused_seconds, pausedAt);
  const restingSeconds = useElapsedSeconds(
    restingSet?.rest_started_at ?? null,
    restingSet?.rest_paused_seconds,
    pausedAt
  );
  const currentPauseSeconds = useElapsedSeconds(pausedAt);
  const restLeftSeconds = restTargetSeconds - restingSeconds;

  let activity: Exclude<PanelPhase, 'paused'> = 'ready';
  if (runningSet) {
    activity = 'working';
  } else if (restingSet) {
    activity = restLeftSeconds > 0 ? 'resting' : 'restOver';
  }
  const phase: PanelPhase = pausedAt ? 'paused' : activity;

  const setLabel = t('timer.set', { number: setNumber });
  const dialByActivity = {
    ready: {
      time: formatShortClock(0),
      litNotches: 0,
      label: isExerciseFinished ? t('timer.exerciseDone') : setLabel,
    },
    working: {
      time: formatShortClock(workingSeconds),
      litNotches: (workingSeconds % NOTCH_COUNT) + 1,
      label: setLabel,
    },
    resting: {
      time: formatShortClock(restLeftSeconds),
      litNotches: Math.ceil((restLeftSeconds / restTargetSeconds) * NOTCH_COUNT),
      label: t('timer.rest'),
    },
    restOver: {
      time: `+${formatShortClock(-restLeftSeconds)}`,
      litNotches: NOTCH_COUNT,
      label: t('timer.restOver'),
    },
  };
  const dial = dialByActivity[activity];
  const pauseHint = phase === 'paused' ? t('timer.pausedFor', { time: formatShortClock(currentPauseSeconds) }) : null;

  const restTargetButton = (difference: number, isDisabled: boolean) => (
    <button
      type="button"
      onClick={() => onRestTargetChange(restTargetSeconds + difference)}
      disabled={isDisabled}
      className="min-h-[44px] min-w-[64px] rounded-full px-3 text-sm font-semibold active:opacity-60 disabled:opacity-40"
    >
      {t(difference < 0 ? 'timer.lessRest' : 'timer.moreRest', { seconds: Math.abs(difference) })}
    </button>
  );

  const mainAction = {
    ready: { icon: PlayIcon, label: t(isExerciseFinished ? 'timer.oneMoreSet' : 'exercise.startSet'), run: onStartSet },
    working: { icon: CheckIcon, label: t('timer.done'), run: onFinishSet },
    resting: { icon: PlayIcon, label: t('timer.nextSet'), run: onStartSet },
    restOver: { icon: PlayIcon, label: t('timer.nextSet'), run: onStartSet },
    paused: { icon: PlayIcon, label: t('timer.resume'), run: onResume },
  }[phase];
  const MainIcon = mainAction.icon;

  return (
    <section className={cn('rounded-card p-5 shadow-card transition-colors duration-500', PANEL_CLASSES[phase])}>
      <PlateDial {...dial} hint={pauseHint} />

      {(phase === 'resting' || phase === 'restOver') && (
        <div className="mt-3 flex items-center justify-center gap-1">
          {restTargetButton(-REST_TARGET_STEP_SECONDS, restTargetSeconds <= MIN_REST_TARGET_SECONDS)}
          <span className="min-w-[104px] text-center text-sm font-medium">
            {t('timer.restTarget', { time: formatShortClock(restTargetSeconds) })}
          </span>
          {restTargetButton(REST_TARGET_STEP_SECONDS, restTargetSeconds >= MAX_REST_TARGET_SECONDS)}
        </div>
      )}

      {restingSet && <div className="mt-3">{resultEditor}</div>}

      <div className="mt-5 flex gap-3">
        <Button
          size="lg"
          className={cn('min-w-0 flex-1 px-4', MAIN_BUTTON_CLASSES[phase])}
          onClick={mainAction.run}
          loading={busy}
        >
          <MainIcon className="h-5 w-5 shrink-0" />
          {mainAction.label}
        </Button>
        {phase !== 'paused' && (
          <button
            type="button"
            onClick={onPause}
            disabled={busy}
            aria-label={t('timer.pause')}
            className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full before:absolute before:inset-0 before:rounded-full before:bg-current before:opacity-10 active:scale-95"
          >
            <PauseIcon className="h-6 w-6" />
          </button>
        )}
      </div>

      {canFinishExercise && phase !== 'paused' && !runningSet && (
        <button
          type="button"
          onClick={onFinishExercise}
          disabled={busy}
          className="mt-2 min-h-[48px] w-full rounded-full text-center font-semibold active:scale-[0.98]"
        >
          {t('timer.finishExercise')}
        </button>
      )}
    </section>
  );
}
