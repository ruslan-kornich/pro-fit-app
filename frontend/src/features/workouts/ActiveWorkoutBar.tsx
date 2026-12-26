import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronIcon, DumbbellIcon, PauseIcon } from '../../components/icons';
import { useActiveWorkout } from './ActiveWorkoutContext';
import { useElapsedSeconds } from './useElapsedSeconds';
import { formatClock, formatShortClock } from './formatters';
import { findSet, isSetResting, isSetRunning } from './workoutPhase';

export default function ActiveWorkoutBar() {
  const { t } = useTranslation('workouts');
  const { activeWorkout, restTargetSeconds } = useActiveWorkout();
  const location = useLocation();
  const running = findSet(activeWorkout, isSetRunning);
  const resting = findSet(activeWorkout, isSetResting);
  const pausedAt = activeWorkout?.paused_at ?? null;
  const workoutSeconds = useElapsedSeconds(
    activeWorkout?.started_at ?? null,
    activeWorkout?.paused_seconds,
    pausedAt
  );
  const runningSeconds = useElapsedSeconds(
    running?.workoutSet.started_at ?? null,
    running?.workoutSet.paused_seconds,
    pausedAt
  );
  const restSeconds = useElapsedSeconds(
    resting?.workoutSet.rest_started_at ?? null,
    resting?.workoutSet.rest_paused_seconds,
    pausedAt
  );

  if (!activeWorkout || location.pathname.startsWith(`/workouts/${activeWorkout.id}`)) {
    return null;
  }

  const workoutPath = `/workouts/${activeWorkout.id}`;
  const currentBlock = running?.block ?? resting?.block;
  const restLeftSeconds = restTargetSeconds - restSeconds;

  let label = t('activeBar.label');
  let time = formatClock(workoutSeconds);
  if (pausedAt) {
    label = t('timer.paused');
  } else if (running) {
    label = t('activeBar.set');
    time = formatShortClock(runningSeconds);
  } else if (resting) {
    label = t(restLeftSeconds > 0 ? 'timer.rest' : 'timer.restOver');
    time = restLeftSeconds > 0 ? formatShortClock(restLeftSeconds) : `+${formatShortClock(-restLeftSeconds)}`;
  }
  const StatusIcon = pausedAt ? PauseIcon : DumbbellIcon;

  return (
    <Link
      to={currentBlock ? `${workoutPath}/exercises/${currentBlock.id}` : workoutPath}
      className="fixed left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-md flex items-center justify-between rounded-full bg-surface-900 text-white px-5 py-3.5 shadow-float active:scale-[0.98] transition-transform"
      style={{ bottom: 'calc(5.75rem + env(safe-area-inset-bottom, 0px))' }}
    >
      <span className="flex items-center gap-2 text-sm font-semibold"><StatusIcon className="h-5 w-5 text-primary-400" />{label}</span>
      <span className="text-sm tabular-nums">{time}<ChevronIcon className="inline h-3.5 w-3.5 ml-1.5 text-white/60" /></span>
    </Link>
  );
}
