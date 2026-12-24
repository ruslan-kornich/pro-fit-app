import React from 'react';
import { cn } from '../utils/cn';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  disabled,
  ...props
}: ButtonProps) {
  const variants = {
    primary: 'bg-gradient-to-r from-primary-600 to-primary-500 text-white shadow-button hover:shadow-button-hover',
    secondary: 'bg-surface-200/70 text-surface-800 hover:bg-surface-200',
    outline: 'bg-white text-surface-900 shadow-card hover:shadow-card-hover',
    ghost: 'text-surface-600 hover:bg-surface-200/60',
    danger: 'bg-red-600 text-white shadow-button hover:bg-red-700',
  };

  const sizes = {
    sm: 'min-h-[40px] px-4 text-sm',
    md: 'min-h-[48px] px-5 text-base',
    lg: 'min-h-[56px] px-7 text-lg',
  };

  return (
    <button
      className={cn(
        'relative inline-flex items-center justify-center rounded-full font-semibold transition-all duration-500 ease-spring active:scale-[0.96] active:duration-100 disabled:cursor-not-allowed',
        !loading && 'disabled:opacity-50',
        variants[variant],
        sizes[size],
        className
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      <span
        className={cn(
          'inline-flex items-center justify-center gap-2 transition-opacity duration-200',
          loading && 'opacity-0'
        )}
      >
        {children}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-0 flex items-center justify-center transition-opacity duration-200',
          loading ? 'opacity-100' : 'opacity-0'
        )}
      >
        <span className={cn('h-5 w-5 rounded-full border-[2.5px] border-current border-r-transparent', loading && 'animate-spin')} />
      </span>
    </button>
  );
}
