import type { ReactNode } from 'react';
import { cn } from '../../../utils/cn';

const NOTCH_COUNT = 60;
const DIAL_SIZE = 264;
const CENTER = DIAL_SIZE / 2;
const NOTCH_INNER_RADIUS = 113;
const NOTCH_OUTER_RADIUS = 127;
const LARGE_TIME_MAX_LENGTH = 5;

interface PlateDialProps {
  /** How many of the 60 rim notches are lit, clockwise from the top. */
  litNotches: number;
  time: string;
  label: string;
  hint?: ReactNode;
}

/** A weight plate seen from the front: the grip notches on its rim count the seconds. */
export default function PlateDial({ litNotches, time, label, hint }: PlateDialProps) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[264px]">
      <svg viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`} className="h-full w-full -rotate-90" aria-hidden="true">
        {Array.from({ length: NOTCH_COUNT }, (_, index) => (
          <line
            key={index}
            x1={CENTER + NOTCH_INNER_RADIUS}
            x2={CENTER + NOTCH_OUTER_RADIUS}
            y1={CENTER}
            y2={CENTER}
            transform={`rotate(${(index * 360) / NOTCH_COUNT} ${CENTER} ${CENTER})`}
            stroke="currentColor"
            strokeWidth={5.5}
            strokeLinecap="round"
            className="transition-opacity duration-300"
            opacity={index < litNotches ? 1 : 0.18}
          />
        ))}
        <circle cx={CENTER} cy={CENTER} r={100} fill="currentColor" opacity={0.06} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[15px] font-semibold">{label}</span>
        <span
          role="timer"
          aria-label={label}
          className={cn(
            'my-1 font-bold leading-none tracking-[-0.045em] tabular-nums',
            time.length > LARGE_TIME_MAX_LENGTH ? 'text-[52px]' : 'text-[68px]'
          )}
        >
          {time}
        </span>
        <span className="min-h-[20px] text-sm font-medium opacity-80">{hint}</span>
      </div>
    </div>
  );
}
