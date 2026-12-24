import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Card from '../../../components/Card';
import { getWorkoutRewards } from '../../../api/workouts';
import type { Workout } from '../../../types/workouts';
import type { WorkoutRewards } from '../../../types/workoutProgress';
import { achievementEmoji } from './achievementEmoji';

export default function WorkoutRewardsCard({ workout }: { workout: Workout }) {
  const { t } = useTranslation('workouts');
  const [rewards, setRewards] = useState<WorkoutRewards | null>(null);

  useEffect(() => {
    let isCurrent = true;
    getWorkoutRewards(workout.id)
      .then((loadedRewards) => isCurrent && setRewards(loadedRewards))
      .catch(() => isCurrent && setRewards(null));
    return () => {
      isCurrent = false;
    };
  }, [workout]);

  if (!rewards) {
    return null;
  }

  return (
    <Card className="bg-amber-50 border-amber-200 animate-scale-in space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-2xl font-bold text-amber-700">
          {t('progress.earned', { experience: rewards.experience })}
        </p>
        {rewards.level > rewards.previous_level && (
          <p className="font-semibold text-amber-800">⭐ {t('progress.levelUp', { level: rewards.level })}</p>
        )}
      </div>
      {rewards.unlocked_achievements.map((achievement) => (
        <p key={achievement.key} className="text-sm text-amber-900">
          {achievementEmoji(achievement.key)}{' '}
          <span className="font-semibold">{t(`progress.achievements.${achievement.key}.title`)}</span>
          {' · '}
          {t(`progress.achievements.${achievement.key}.goal`, { target: achievement.target })}
        </p>
      ))}
    </Card>
  );
}
