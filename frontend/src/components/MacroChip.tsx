import type { ComponentType } from 'react';
import { cn } from '../utils/cn';

interface MacroChipProps {
  icon: ComponentType<{ className?: string }>;
  grams: number | null;
  label: string;
  className: string;
}

export default function MacroChip({ icon: MacroIcon, grams, label, className }: MacroChipProps) {
  return (
    <span
      title={label}
      className={cn('inline-flex items-center gap-1 rounded-full py-0.5 pl-1 pr-2 leading-5 text-white', className)}
    >
      <MacroIcon className="h-4 w-4" />
      <span className="sr-only">{label}</span>
      {Math.round(grams ?? 0)}
    </span>
  );
}
