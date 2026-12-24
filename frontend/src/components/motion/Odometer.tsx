import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { cn } from '../../utils/cn';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const DIGIT_SPRING = { type: 'spring', stiffness: 140, damping: 21 } as const;

interface OdometerProps {
  value: number;
  className?: string;
}

function groupThousands(value: number): string {
  return String(Math.abs(Math.round(value))).replace(/\B(?=(\d{3})+$)/g, '\u2009');
}

export default function Odometer({ value, className }: OdometerProps) {
  const text = groupThousands(value);
  const characters = text.split('');

  return (
    <span className={cn('inline-flex tabular-nums', className)}>
      <span className="sr-only">{Math.round(value)}</span>
      <span aria-hidden="true" className="inline-flex h-[1.1em] overflow-hidden leading-[1.1]">
        {value < 0 && <span className="leading-[1.1]">−</span>}
        <AnimatePresence initial={false}>
          {characters.map((character, index) => {
            const placeFromRight = characters.length - index;
            const isDigit = character !== '\u2009';
            return (
              <m.span
                key={placeFromRight}
                className="relative inline-block h-[1.1em] shrink-0"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: isDigit ? '1ch' : '0.16em', opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={DIGIT_SPRING}
              >
                <span className="invisible leading-[1.1]">0</span>
                {isDigit && (
                  <m.span
                    className="absolute inset-x-0 top-0 flex flex-col items-center"
                    initial={{ y: '0%' }}
                    animate={{ y: `${Number(character) * -10}%` }}
                    transition={{ ...DIGIT_SPRING, delay: (placeFromRight - 1) * 0.03 }}
                  >
                    {DIGITS.map((digit) => (
                      <span key={digit} className="h-[1.1em] leading-[1.1]">
                        {digit}
                      </span>
                    ))}
                  </m.span>
                )}
              </m.span>
            );
          })}
        </AnimatePresence>
      </span>
    </span>
  );
}
