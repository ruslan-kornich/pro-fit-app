import { CalendarIcon } from './icons';

interface DateButtonProps {
  label: string;
  onClick: () => void;
}

export default function DateButton({ label, onClick }: DateButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-surface-700 shadow-card transition-transform duration-500 ease-spring active:scale-90"
    >
      <CalendarIcon className="h-[22px] w-[22px]" />
    </button>
  );
}
