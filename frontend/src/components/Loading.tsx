import { cn } from '../utils/cn';

interface LoadingProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZES = {
  sm: 'h-4 w-4 border-2',
  md: 'h-8 w-8 border-[3px]',
  lg: 'h-11 w-11 border-4',
};

export default function Loading({ size = 'md', className }: LoadingProps) {
  return (
    <div role="status" className={cn('flex items-center justify-center', className)}>
      <span className={cn('animate-spin rounded-full border-surface-300/60 border-t-primary-500', SIZES[size])} />
    </div>
  );
}
