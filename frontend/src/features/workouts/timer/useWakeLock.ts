import { useEffect } from 'react';

/** Keeps the screen on; the browser drops the lock when the page is hidden, so it is requested again on return. */
export function useWakeLock(isEnabled: boolean): void {
  useEffect(() => {
    if (!isEnabled || !('wakeLock' in navigator)) {
      return;
    }
    let wakeLock: WakeLockSentinel | null = null;
    let isCancelled = false;

    const requestLock = async () => {
      if (document.visibilityState !== 'visible') {
        return;
      }
      try {
        const acquiredLock = await navigator.wakeLock.request('screen');
        if (isCancelled) {
          await acquiredLock.release();
        } else {
          wakeLock = acquiredLock;
        }
      } catch {
        // Denied in battery saver mode: the timers still work without it.
      }
    };

    requestLock();
    document.addEventListener('visibilitychange', requestLock);
    return () => {
      isCancelled = true;
      document.removeEventListener('visibilitychange', requestLock);
      wakeLock?.release().catch(() => undefined);
    };
  }, [isEnabled]);
}
