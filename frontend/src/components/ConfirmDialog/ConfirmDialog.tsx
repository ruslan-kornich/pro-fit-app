import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '../../utils/cn';
import type { ConfirmOptions } from './ConfirmContext';

const EXIT_DURATION_MS = 200;

interface ConfirmDialogProps {
  isOpen: boolean;
  options: ConfirmOptions | null;
  onConfirm: () => void;
  onCancel: () => void;
  onClosed: () => void;
}

function TrashIcon() {
  return (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8} aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
      />
    </svg>
  );
}

function QuestionIcon() {
  return (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8} aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z"
      />
    </svg>
  );
}

export default function ConfirmDialog({ isOpen, options, onConfirm, onCancel, onClosed }: ConfirmDialogProps) {
  const { t } = useTranslation('common');
  const titleId = useId();
  const messageId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  const tone = options?.tone ?? 'danger';
  const isDanger = tone === 'danger';

  useEffect(() => {
    if (isOpen) {
      previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
      setIsMounted(true);
      const frame = requestAnimationFrame(() => setIsVisible(true));
      return () => cancelAnimationFrame(frame);
    }
    setIsVisible(false);
    const timer = window.setTimeout(() => {
      setIsMounted(false);
      onClosed();
      previouslyFocusedRef.current?.focus?.();
    }, EXIT_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [isOpen, onClosed]);

  useEffect(() => {
    if (isVisible) {
      (isDanger ? cancelButtonRef : confirmButtonRef).current?.focus();
    }
  }, [isVisible, isDanger]);

  if (!isMounted || !options) {
    return null;
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onCancel();
      return;
    }
    if (event.key === 'Tab') {
      const focusableButtons = [cancelButtonRef.current, confirmButtonRef.current].filter(
        (button): button is HTMLButtonElement => button !== null,
      );
      const currentIndex = focusableButtons.indexOf(document.activeElement as HTMLButtonElement);
      const nextIndex = event.shiftKey
        ? (currentIndex - 1 + focusableButtons.length) % focusableButtons.length
        : (currentIndex + 1) % focusableButtons.length;
      event.preventDefault();
      focusableButtons[nextIndex]?.focus();
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4"
      onKeyDown={handleKeyDown}
    >
      <div
        className={cn(
          'absolute inset-0 bg-surface-900/40 backdrop-blur-[2px] transition-opacity duration-200 motion-reduce:transition-none',
          isVisible ? 'opacity-100' : 'opacity-0',
        )}
        onClick={onCancel}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={options.message ? messageId : undefined}
        className={cn(
          'relative w-full sm:max-w-sm bg-white shadow-float',
          'rounded-t-nav sm:rounded-card',
          'px-6 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:pb-6',
          'transition-all duration-200 ease-spring motion-reduce:transition-none',
          isVisible
            ? 'translate-y-0 sm:scale-100 opacity-100'
            : 'translate-y-full sm:translate-y-2 sm:scale-95 opacity-0',
        )}
      >
        <div className="mx-auto mb-5 h-1 w-10 rounded-pill bg-surface-200 sm:hidden" aria-hidden="true" />

        <div
          className={cn(
            'mb-4 flex h-12 w-12 items-center justify-center rounded-input',
            isDanger ? 'bg-red-50 text-red-500' : 'bg-primary-50 text-primary-600',
          )}
        >
          {isDanger ? <TrashIcon /> : <QuestionIcon />}
        </div>

        <h2 id={titleId} className="text-lg font-semibold leading-snug text-surface-900 text-balance">
          {options.title}
        </h2>
        {options.message && (
          <p id={messageId} className="mt-1.5 text-[15px] leading-relaxed text-surface-500 text-pretty">
            {options.message}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            ref={cancelButtonRef}
            type="button"
            onClick={onCancel}
            className="min-h-[48px] sm:min-h-[44px] px-5 rounded-button font-semibold text-surface-700 bg-surface-100 hover:bg-surface-200 active:scale-[0.97] transition-all duration-200 ease-spring focus:outline-none focus-visible:ring-2 focus-visible:ring-surface-400 focus-visible:ring-offset-2"
          >
            {options.cancelLabel ?? t('buttons.cancel')}
          </button>
          <button
            ref={confirmButtonRef}
            type="button"
            onClick={onConfirm}
            className={cn(
              'min-h-[48px] sm:min-h-[44px] px-5 rounded-button font-semibold text-white active:scale-[0.97] transition-all duration-200 ease-spring focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
              isDanger
                ? 'bg-red-500 hover:bg-red-600 focus-visible:ring-red-500'
                : 'bg-primary-600 hover:bg-primary-700 focus-visible:ring-primary-500',
            )}
          >
            {options.confirmLabel ?? (isDanger ? t('buttons.delete') : t('buttons.confirm'))}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
