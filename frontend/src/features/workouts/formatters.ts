const SECONDS_PER_HOUR = 3600;

function padTwoDigits(value: number): string {
  return value.toString().padStart(2, '0');
}

export function formatClock(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / SECONDS_PER_HOUR);
  const minutes = Math.floor((safeSeconds % SECONDS_PER_HOUR) / 60);
  const seconds = safeSeconds % 60;
  return `${padTwoDigits(hours)}:${padTwoDigits(minutes)}:${padTwoDigits(seconds)}`;
}

export function formatShortClock(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(safeSeconds / 60)}:${padTwoDigits(safeSeconds % 60)}`;
}

export function splitDuration(totalSeconds: number): { hours: number; minutes: number } {
  const totalMinutes = Math.round(Math.max(0, totalSeconds) / 60);
  return { hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60 };
}

export function secondsSince(isoString: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(isoString).getTime()) / 1000));
}

export function dateLocale(language: string): string {
  return language === 'uk' ? 'uk-UA' : 'en-US';
}

export function toLocalDateTimeInputValue(isoString: string): string {
  const date = new Date(isoString);
  const offsetMilliseconds = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMilliseconds).toISOString().slice(0, 16);
}

export function localInputToIso(localValue: string): string {
  return new Date(localValue).toISOString();
}

export function parseWeightInput(rawValue: string): number | null | undefined {
  const trimmed = rawValue.trim().replace(',', '.');
  if (!trimmed) {
    return null;
  }
  const weight = Number(trimmed);
  return Number.isFinite(weight) && weight >= 0 ? weight : undefined;
}

export function parseRepsInput(rawValue: string): number | undefined {
  const reps = Number(rawValue.trim());
  return Number.isInteger(reps) && reps > 0 ? reps : undefined;
}
