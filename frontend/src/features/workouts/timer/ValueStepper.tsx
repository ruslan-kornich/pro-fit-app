interface ValueStepperProps {
  label: string;
  value: string;
  step: number;
  firstValue: number;
  minimum: number;
  inputMode: 'numeric' | 'decimal';
  decreaseLabel: string;
  increaseLabel: string;
  onChange: (value: string) => void;
}

const STEP_BUTTON_CLASS =
  'flex h-12 w-11 shrink-0 items-center justify-center rounded-full text-2xl font-medium text-surface-600 active:bg-surface-100';

export default function ValueStepper({
  label,
  value,
  step,
  firstValue,
  minimum,
  inputMode,
  decreaseLabel,
  increaseLabel,
  onChange,
}: ValueStepperProps) {
  const numericValue = Number(value.trim().replace(',', '.'));
  const hasValue = value.trim() !== '' && Number.isFinite(numericValue);

  const changeBy = (difference: number) =>
    onChange(String(hasValue ? Math.max(minimum, numericValue + difference) : firstValue));

  return (
    <div className="min-w-0 flex-1">
      <p className="mb-1.5 text-center text-sm font-medium">{label}</p>
      <div className="flex items-center rounded-full bg-white">
        <button type="button" aria-label={decreaseLabel} onClick={() => changeBy(-step)} className={STEP_BUTTON_CLASS}>
          −
        </button>
        <input
          aria-label={label}
          inputMode={inputMode}
          value={value}
          placeholder="–"
          onChange={(event) => onChange(event.target.value)}
          onFocus={(event) => event.target.select()}
          className="h-12 w-full min-w-0 bg-transparent text-center text-xl font-bold text-surface-900 outline-none placeholder:text-surface-400 focus-visible:underline"
        />
        <button type="button" aria-label={increaseLabel} onClick={() => changeBy(step)} className={STEP_BUTTON_CLASS}>
          +
        </button>
      </div>
    </div>
  );
}
