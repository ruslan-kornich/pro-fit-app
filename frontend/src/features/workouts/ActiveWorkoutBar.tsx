import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronIcon, DumbbellIcon } from '../../components/icons';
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
      className="fixed left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-md flex items-center justify-between rounded-full bg-surface-900 text-white px-5 py-3.5 shadow-float active:scale-[0.98] transition-transform"
      style={{ bottom: 'calc(5.75rem + env(safe-area-inset-bottom, 0px))' }}
    >
      <span className="flex items-center gap-2 text-sm font-semibold"><DumbbellIcon className="h-5 w-5 text-primary-400" />{t('activeBar.label')}</span>
      <span className="text-sm tabular-nums">{formatClock(elapsedSeconds)}<ChevronIcon className="inline h-3.5 w-3.5 ml-1.5 text-white/60" /></span>
    </Link>
  );
}
