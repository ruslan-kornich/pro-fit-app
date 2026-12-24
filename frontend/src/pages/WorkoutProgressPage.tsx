import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Card from '../components/Card';
import Loading from '../components/Loading';
import ProgressBar from '../components/ProgressBar';
import { getWorkoutProgress } from '../api/workouts';
import { ChevronIcon, MedalObject } from '../components/icons';
import { achievementIcon } from '../features/workouts/progress/achievementIcon';
import LevelCard from '../features/workouts/progress/LevelCard';
import type { WorkoutProgress } from '../types/workoutProgress';

export default function WorkoutProgressPage() {
  const { t } = useTranslation('workouts');
  const { t: tCommon } = useTranslation('common');
  const [progress, setProgress] = useState<WorkoutProgress | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  const loadProgress = useCallback(() => {
    setLoadFailed(false);
    getWorkoutProgress()
      .then(setProgress)
      .catch(() => setLoadFailed(true));
  }, []);

  useEffect(loadProgress, [loadProgress]);

  return (
    <div className="p-4 space-y-4 animate-fade-in">
      <header className="pt-1 space-y-1">
        <Link to="/workouts" className="-ml-1 inline-flex min-h-[40px] items-center gap-1 text-sm text-primary-600 font-semibold">
          <ChevronIcon className="h-4 w-4 rotate-180" />
          {t('title')}
        </Link>
        <h1 className="text-2xl font-bold text-surface-900 tracking-tight">{t('progress.title')}</h1>
      </header>

      {loadFailed && (
        <div className="text-center py-6">
          <p className="text-red-500 mb-3 font-medium">{t('errors.generic')}</p>
          <button onClick={loadProgress} className="text-primary-600 font-semibold">
            {tCommon('buttons.retry')}
          </button>
        </div>
      )}

      {!progress && !loadFailed && (
        <div className="flex justify-center py-8">
          <Loading size="lg" />
        </div>
      )}

      {progress && (
        <>
          <LevelCard progress={progress} />
          <p className="text-sm text-surface-500">{t('progress.rules')}</p>

          <h2 className="pt-2 text-lg font-bold text-surface-900">{t('progress.muscles')}</h2>
          <Card className="space-y-3">
            {progress.muscle_groups.map((group) => (
              <div key={group.muscle_group}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-surface-700">
                    {t(`progress.muscleGroups.${group.muscle_group}`)}
                  </span>
                  <span className="text-surface-500">{t('progress.level', { level: group.level })}</span>
                </div>
                <ProgressBar
                  value={group.experience - group.level_experience}
                  max={group.next_level_experience - group.level_experience}
                  size="sm"
                />
              </div>
            ))}
          </Card>

          <h2 className="pt-2 text-lg font-bold text-surface-900">{t('progress.achievementsTitle')}</h2>
          <div className="grid grid-cols-2 gap-3">
            {progress.achievements.map((achievement) => {
              const isUnlocked = achievement.tier > 0;
              return (
                <Card key={achievement.key} className="p-4 flex flex-col gap-3">
                  <div className="flex items-start justify-between">
                    <MedalObject glyph={achievementIcon(achievement.key)} isUnlocked={isUnlocked} className="h-[60px] w-[60px]" />
                    <span className="text-xs font-semibold text-surface-500">
                      {achievement.tier}/{achievement.tiers_count}
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-sm text-surface-900">
                      {t(`progress.achievements.${achievement.key}.title`)}
                    </p>
                    <p className="text-xs text-surface-500">
                      {achievement.next_target === null
                        ? t('progress.completed')
                        : t(`progress.achievements.${achievement.key}.goal`, { target: achievement.next_target })}
                    </p>
                  </div>
                  {achievement.next_target !== null && (
                    <ProgressBar value={achievement.value} max={achievement.next_target} />
                  )}
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
