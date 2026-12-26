import { useEffect, useState } from 'react';
import { secondsSince } from './formatters';

const TICK_MILLISECONDS = 250;

export function getElapsedSeconds(startedAt: string | null, pausedSeconds = 0, pausedAt: string | null = null): number {
  if (!startedAt) {
    return 0;
  }
  const ongoingPauseSeconds = pausedAt ? secondsSince(pausedAt) : 0;
  return Math.max(0, secondsSince(startedAt) - ongoingPauseSeconds - pausedSeconds);
}

/** Seconds since the start without pauses; stands still while `pausedAt` is set. */
export function useElapsedSeconds(
  startedAt: string | null,
  pausedSeconds = 0,
  pausedAt: string | null = null
): number {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!startedAt || pausedAt) {
      return;
    }
    const intervalId = window.setInterval(() => setTick(secondsSince(startedAt)), TICK_MILLISECONDS);
    return () => window.clearInterval(intervalId);
  }, [startedAt, pausedAt]);

  return getElapsedSeconds(startedAt, pausedSeconds, pausedAt);
}
