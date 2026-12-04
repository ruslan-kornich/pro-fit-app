import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useActiveWorkout } from './ActiveWorkoutContext';
import { useElapsedSeconds } from './useElapsedSeconds';
import { formatClock } from './formatters';

export default function ActiveWorkoutBar() {
  const { t } = useTranslation('workouts');
  const { activeWorkout } = useActiveWorkout();
  const location = useLocation();
  const elapsedSeconds = useElapsedSeconds(activeWorkout?.started_at ?? null);

  if (!activeWorkout || location.pathname.startsWith(`/workouts/${activeWorkout.id}`)) {
    return null;
  }

  return (
    <Link
      to={`/workouts/${activeWorkout.id}`}
      className="fixed left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-md flex items-center justify-between rounded-2xl bg-surface-900 text-white px-4 py-3 shadow-float active:scale-[0.98] transition-transform"
      style={{ bottom: 'calc(4.75rem + env(safe-area-inset-bottom, 0px))' }}
    >
      <span className="text-sm font-semibold">{t('activeBar.label')}</span>
      <span className="text-sm font-mono tabular-nums">{formatClock(elapsedSeconds)} →</span>
    </Link>
  );
}
