import * as m from 'motion/react-m';
import { cn } from '../utils/cn';
import { PANEL_SPRING } from './motion/springs';

interface ProgressBarProps {
  value: number;
  max: number;
  size?: 'sm' | 'md';
  trackClassName?: string;
  fillClassName?: string;
  className?: string;
}

export default function ProgressBar({
  value,
  max,
  size = 'sm',
  trackClassName = 'bg-surface-100',
  fillClassName = 'bg-primary-500',
  className,
}: ProgressBarProps) {
  const percentage = max > 0 ? Math.min(Math.max((value / max) * 100, 0), 100) : 0;

  return (
    <span
      className={cn('block w-full overflow-hidden rounded-full', size === 'sm' ? 'h-2' : 'h-2.5', trackClassName, className)}
    >
      <m.span
        className={cn('block h-full rounded-full', fillClassName)}
        initial={{ width: '0%' }}
        animate={{ width: `${percentage}%` }}
        transition={PANEL_SPRING}
      />
    </span>
  );
}
