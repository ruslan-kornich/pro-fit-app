import { useTranslation } from 'react-i18next';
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
        'block w-full text-left rounded-card p-4 text-white bg-gradient-primary shadow-card',
        onClick && 'transition-transform active:scale-[0.98]'
      )}
    >
      <span className="flex items-center gap-4">
        <span className="w-14 h-14 shrink-0 rounded-full bg-white/20 border-2 border-white/60 flex items-center justify-center text-2xl font-bold">
          {overall.level}
        </span>
        <span className="flex-1 min-w-0">
          <span className="flex justify-between items-baseline gap-2">
            <span className="font-bold">{t('progress.level', { level: overall.level })}</span>
            <span className="text-sm tabular-nums">
              {t('progress.experienceOf', { earned, total: levelSize })}
            </span>
          </span>
          <span className="block h-2.5 mt-2 rounded-pill bg-white/25 overflow-hidden">
            <span
              className="block h-full rounded-pill bg-white transition-all duration-500"
              style={{ width: `${(earned / levelSize) * 100}%` }}
            />
          </span>
        </span>
        {onClick && <span aria-hidden="true">›</span>}
      </span>
      <span className="flex justify-between gap-2 mt-3 text-sm">
        <span>🔥 {t('progress.weekStreak', { weeks: week_streak })}</span>
        <span>{t('progress.weekGoal', { done: week_workouts, goal: weekly_goal })}</span>
      </span>
    </Container>
  );
}
