import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as m from 'motion/react-m';
import { MedalObject } from '../../../components/icons';
import { SETTLE_SPRING } from '../../../components/motion/springs';
import Card from '../../../components/Card';
import { getWorkoutRewards } from '../../../api/workouts';
import type { Workout } from '../../../types/workouts';
import type { WorkoutRewards } from '../../../types/workoutProgress';
import { achievementIcon } from './achievementIcon';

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
    <Card className="space-y-3 p-5 text-center">
      <m.p
        className="text-4xl font-extrabold tracking-tight text-primary-600"
        initial={{ scale: 0.5 }}
        animate={{ scale: 1 }}
        transition={SETTLE_SPRING}
      >
        {t('progress.earned', { experience: rewards.experience })}
      </m.p>
      {rewards.level > rewards.previous_level && (
        <p className="font-bold text-surface-900">{t('progress.levelUp', { level: rewards.level })}</p>
      )}
      {rewards.unlocked_achievements.map((achievement, index) => (
        <div key={achievement.key} className="flex items-center gap-3 rounded-[16px] bg-surface-50 p-3 text-left">
          <m.span
            initial={{ scale: 0, rotate: -40 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 0.25 + index * 0.12 }}
          >
            <MedalObject glyph={achievementIcon(achievement.key)} />
          </m.span>
          <span>
            <span className="block font-semibold text-surface-900">
              {t(`progress.achievements.${achievement.key}.title`)}
            </span>
            <span className="block text-sm text-surface-500">
              {t(`progress.achievements.${achievement.key}.goal`, { target: achievement.target })}
            </span>
          </span>
        </div>
      ))}
    </Card>
  );
}
