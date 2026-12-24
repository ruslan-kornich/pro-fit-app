import { useTranslation } from 'react-i18next';
import { ChevronIcon, FlameObject } from '../../../components/icons';
import Odometer from '../../../components/motion/Odometer';
import ProgressBar from '../../../components/ProgressBar';
import { cn } from '../../../utils/cn';
import type { WorkoutProgress } from '../../../types/workoutProgress';

interface LevelCardProps {
  progress: WorkoutProgress;
  onClick?: () => void;
}

export default function LevelCard({ progress, onClick }: LevelCardProps) {
  const { t } = useTranslation('workouts');
  const { overall, week_streak, week_workouts, weekly_goal } = progress;
  const levelSize = overall.next_level_experience - overall.level_experience;
  const earned = overall.experience - overall.level_experience;
  const Container = onClick ? 'button' : 'div';

  return (
    <Container
      onClick={onClick}
      className={cn(
        'block w-full rounded-[26px] bg-gradient-primary p-5 text-left text-white shadow-card',
        onClick && 'transition-transform duration-500 ease-spring active:scale-[0.98] active:duration-100'
      )}
    >
      <span className="flex items-center gap-4">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[18px] bg-white text-primary-600">
          <Odometer value={overall.level} className="text-3xl font-extrabold" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="text-lg font-bold">{t('progress.level', { level: overall.level })}</span>
            <span className="text-[13px] text-white/90">
              {t('progress.experienceOf', { earned, total: levelSize })}
            </span>
          </span>
          <ProgressBar value={earned} max={levelSize} size="md" trackClassName="mt-2.5 bg-white/25" fillClassName="bg-white" />
        </span>
        {onClick && <ChevronIcon className="h-4 w-4 text-white/50" />}
      </span>
      <span className="mt-4 flex items-center justify-between gap-2 rounded-[14px] bg-white/15 px-3.5 py-2.5 text-[13px]">
        <span className="flex items-center gap-1.5 font-semibold">
          <FlameObject className={cn('h-6 w-6', week_streak === 0 && 'opacity-40 grayscale')} />
          {t('progress.weekStreak', { weeks: week_streak })}
        </span>
        <span className="text-white/90">{t('progress.weekGoal', { done: week_workouts, goal: weekly_goal })}</span>
      </span>
    </Container>
  );
}
