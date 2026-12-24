import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import Calendar from './Calendar';
import { cn } from '../../utils/cn';

interface CalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  daysWithEntries?: Set<string>;
}

export default function CalendarModal({
  isOpen,
  onClose,
  selectedDate,
  onSelectDate,
  daysWithEntries,
}: CalendarModalProps) {
  const { t } = useTranslation('dashboard');
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  const handleBackdropClick = (event: React.MouseEvent) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  const handleSelectDate = (date: Date) => {
    onSelectDate(date);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 !mt-0 z-50 flex items-end justify-center bg-black/50 animate-fade-in"
      onClick={handleBackdropClick}
    >
      <div
        ref={modalRef}
        className={cn(
          "w-full max-w-lg bg-white rounded-t-[28px] p-4 pb-8 animate-slide-up shadow-card",
          "transform transition-transform duration-300 ease-out"
        )}
      >
        <div className="w-12 h-1 bg-surface-200 rounded-full mx-auto mb-3" />
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-surface-900">
            {t('calendar.title')}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-surface-100 rounded-button transition-all duration-200"
            aria-label="Close"
          >
            <svg className="w-5 h-5 text-surface-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <Calendar
          selectedDate={selectedDate}
          onSelectDate={handleSelectDate}
          daysWithEntries={daysWithEntries}
        />
      </div>
    </div>
  );
}
