import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { splitDuration } from './formatters';

export function useDurationLabel(): (totalSeconds: number) => string {
  const { t } = useTranslation('workouts');
  return useCallback(
    (totalSeconds: number) => {
      const { hours, minutes } = splitDuration(totalSeconds);
      return hours > 0 ? t('duration.hoursMinutes', { hours, minutes }) : t('duration.minutes', { minutes });
    },
    [t]
  );
}
