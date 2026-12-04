import { useEffect, useState } from 'react';
import { secondsSince } from './formatters';

export function useElapsedSeconds(startedAt: string | null): number {
  const [elapsedSeconds, setElapsedSeconds] = useState(() => (startedAt ? secondsSince(startedAt) : 0));

  useEffect(() => {
    if (!startedAt) {
      setElapsedSeconds(0);
      return;
    }
    setElapsedSeconds(secondsSince(startedAt));
    const intervalId = window.setInterval(() => setElapsedSeconds(secondsSince(startedAt)), 1000);
    return () => window.clearInterval(intervalId);
  }, [startedAt]);

  return elapsedSeconds;
}
