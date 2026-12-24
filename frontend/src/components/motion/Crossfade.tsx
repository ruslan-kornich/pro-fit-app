import type { ReactNode } from 'react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { cn } from '../../utils/cn';

interface CrossfadeProps {
  stateKey: string;
  children: ReactNode;
  className?: string;
}

/** Layers the outgoing and incoming state in one grid cell so text never snaps. */
export default function Crossfade({ stateKey, children, className }: CrossfadeProps) {
  return (
    <span className={cn('inline-grid justify-items-start items-center', className)}>
      <AnimatePresence initial={false}>
        <m.span
          key={stateKey}
          className="[grid-area:1/1]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
        >
          {children}
        </m.span>
      </AnimatePresence>
    </span>
  );
}
