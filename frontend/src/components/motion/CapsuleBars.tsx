import { useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { cn } from '../../utils/cn';
import { SETTLE_SPRING } from './springs';

export interface CapsuleBar {
  label: string;
  value: number;
  isCurrent?: boolean;
  isOver?: boolean;
}

interface CapsuleBarsProps {
  bars: CapsuleBar[];
  unit: string;
  goal?: number | null;
  height?: number;
}

const MAX_VISIBLE_LABELS = 8;

export default function CapsuleBars({ bars, unit, goal, height = 96 }: CapsuleBarsProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const scaleMax = Math.max(1, goal ? goal * 1.15 : 0, ...bars.map((bar) => bar.value));
  const labelStep = Math.ceil(bars.length / MAX_VISIBLE_LABELS);
  const isDense = bars.length > 14;

  useEffect(() => setSelectedIndex(null), [bars.length]);

  return (
    <div className="relative pt-7">
      {Boolean(goal) && (
        <span
          className="absolute inset-x-0 z-10 border-t-[1.5px] border-dashed border-surface-400/50 pointer-events-none"
          style={{ top: 28 + height * (1 - (goal ?? 0) / scaleMax) }}
        />
      )}
      <div className="flex">
        {bars.map((bar, index) => {
          const isSelected = selectedIndex === index;
          const fill = bar.value > 0 ? Math.max((bar.value / scaleMax) * 100, 9) : 0;
          return (
            <button
              key={index}
              type="button"
              onClick={() => setSelectedIndex(isSelected ? null : index)}
              aria-label={`${bar.label}: ${Math.round(bar.value)} ${unit}`}
              aria-pressed={isSelected}
              className="relative flex-1 min-w-0 flex flex-col items-center gap-2 rounded-[10px]"
            >
              <AnimatePresence>
                {isSelected && (
                  <m.span
                    className={cn(
                      'absolute -top-7 z-20 whitespace-nowrap rounded-full bg-surface-900 px-2.5 py-1 text-[11px] font-semibold text-white pointer-events-none',
                      index < 2 && 'left-0',
                      index > bars.length - 3 && 'right-0'
                    )}
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={SETTLE_SPRING}
                  >
                    {Math.round(bar.value)} {unit}
                  </m.span>
                )}
              </AnimatePresence>
              <m.span
                className={cn(
                  'relative block overflow-hidden rounded-full bg-surface-100',
                  isDense ? 'w-[70%]' : 'w-4'
                )}
                style={{ height }}
                animate={{ scaleX: isSelected ? 1.2 : 1 }}
                transition={SETTLE_SPRING}
              >
                <m.span
                  className={cn(
                    'absolute inset-x-0 bottom-0 rounded-full',
                    bar.isOver ? 'bg-red-500' : isSelected || bar.isCurrent ? 'bg-primary-500' : 'bg-primary-300'
                  )}
                  initial={{ height: '0%' }}
                  animate={{ height: `${fill}%` }}
                  transition={{ ...SETTLE_SPRING, delay: Math.min(index * 0.03, 0.3) }}
                />
              </m.span>
              <span
                className={cn(
                  'h-4 whitespace-nowrap text-[11px] leading-4',
                  bar.isCurrent ? 'font-bold text-surface-900' : 'text-surface-400'
                )}
              >
                {index % labelStep === 0 ? bar.label : ''}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
