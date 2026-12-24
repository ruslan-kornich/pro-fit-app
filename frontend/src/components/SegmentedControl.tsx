import type { ReactNode } from 'react';
import * as m from 'motion/react-m';
import { cn } from '../utils/cn';
import { SLIDE_SPRING } from './motion/springs';

interface Segment<Value extends string> {
  value: Value;
  label: ReactNode;
  icon?: ReactNode;
}

interface SegmentedControlProps<Value extends string> {
  segments: Segment<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  ariaLabel?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export default function SegmentedControl<Value extends string>({
  segments,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  className,
}: SegmentedControlProps<Value>) {
  const activeIndex = segments.findIndex((segment) => segment.value === value);

  return (
    <div role="group" aria-label={ariaLabel} className={cn('rounded-full bg-surface-200/70 p-1', className)}>
      <div className="relative grid auto-cols-fr grid-flow-col">
        {activeIndex >= 0 && (
          <m.span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 rounded-full bg-white shadow-card"
            style={{ width: `${100 / segments.length}%` }}
            initial={false}
            animate={{ x: `${activeIndex * 100}%` }}
            transition={SLIDE_SPRING}
          />
        )}
        {segments.map((segment) => (
          <button
            key={segment.value}
            type="button"
            aria-pressed={segment.value === value}
            onClick={() => onChange(segment.value)}
            className={cn(
              'relative flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition-colors duration-200',
              size === 'sm' ? 'min-h-[36px] px-3.5 text-[13px]' : 'min-h-[44px] px-3 text-sm',
              segment.value === value ? 'text-surface-900' : 'text-surface-500'
            )}
          >
            {segment.icon}
            {segment.label}
          </button>
        ))}
      </div>
    </div>
  );
}
