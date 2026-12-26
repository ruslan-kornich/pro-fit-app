import { CheckIcon, PlusIcon } from '../../components/icons';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../../components/Button';
import Loading from '../../components/Loading';
import { createExercise, listExercises } from '../../api/workouts';
import { toast } from '../../utils/toast';
import { getErrorStatus } from './apiErrors';
import { useExerciseName } from './useExerciseName';
import type { Exercise } from '../../types/workouts';

const RECENT_LIMIT = 5;

interface ExercisePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (exercise: Exercise) => void;
  /** Turns the picker into a multi-select list that stays open until it is closed. */
  selectedIds?: string[];
}

export default function ExercisePickerModal({ isOpen, onClose, onSelect, selectedIds }: ExercisePickerModalProps) {
  const { t } = useTranslation('workouts');
  const exerciseName = useExerciseName();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setQuery('');
    setLoading(true);
    listExercises()
      .then(setExercises)
      .catch(() => toast.error(t('errors.generic')))
      .finally(() => setLoading(false));
  }, [isOpen, t]);

  const namedExercises = useMemo(
    () => exercises.map((exercise) => ({ exercise, displayName: exerciseName(exercise) })),
    [exercises, exerciseName]
  );

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const recentExercises = normalizedQuery
    ? []
    : namedExercises
        .filter(({ exercise }) => exercise.last_used_at)
        .sort((first, second) =>
          (second.exercise.last_used_at ?? '').localeCompare(first.exercise.last_used_at ?? '')
        )
        .slice(0, RECENT_LIMIT);
  const matchingExercises = namedExercises
    .filter(({ displayName }) => displayName.toLocaleLowerCase().includes(normalizedQuery))
    .sort((first, second) => first.displayName.localeCompare(second.displayName));
  const hasExactMatch = namedExercises.some(
    ({ displayName }) => displayName.toLocaleLowerCase() === normalizedQuery
  );
  const canCreate = normalizedQuery.length > 0 && !hasExactMatch;

  const handleCreate = async () => {
    setCreating(true);
    try {
      const created = await createExercise({ name: query.trim() });
      setExercises((current) => [...current, created]);
      setQuery('');
      onSelect(created);
    } catch (error) {
      toast.error(getErrorStatus(error) === 409 ? t('picker.duplicate') : t('errors.generic'));
    } finally {
      setCreating(false);
    }
  };

  if (!isOpen) {
    return null;
  }

  const renderRow = ({ exercise, displayName }: { exercise: Exercise; displayName: string }) => (
    <button
      key={exercise.id}
      onClick={() => onSelect(exercise)}
      aria-pressed={selectedIds?.includes(exercise.id)}
      className="flex w-full items-center justify-between gap-3 text-left px-4 py-3 rounded-[12px] hover:bg-surface-50 active:bg-surface-100 text-surface-800 font-medium"
    >
      {displayName}
      {selectedIds?.includes(exercise.id) && <CheckIcon className="h-5 w-5 shrink-0 text-primary-600" />}
    </button>
  );

  return (
    <div className="fixed inset-0 !mt-0 z-50 flex items-end sm:items-center justify-center bg-black/50">
      <div className="bg-white w-full max-w-lg h-[85vh] sm:h-[70vh] rounded-t-[28px] sm:rounded-[28px] flex flex-col shadow-xl">
        <div className="p-4 border-b border-surface-100 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-surface-900">{t('picker.title')}</h2>
          <button onClick={onClose} aria-label="close" className="text-surface-400 hover:text-surface-600 text-2xl leading-none">
            ×
          </button>
        </div>
        <div className="p-4">
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('picker.search')}
            className="w-full px-4 py-3 rounded-[12px] border border-surface-200 focus:outline-none focus:ring-2 focus:ring-primary-500 text-base"
          />
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-4">
          {loading && (
            <div className="flex justify-center py-6">
              <Loading />
            </div>
          )}
          {!loading && canCreate && (
            <button
              onClick={handleCreate}
              disabled={creating}
              className="w-full text-left px-4 py-3 rounded-[12px] text-primary-600 font-semibold hover:bg-primary-50 disabled:opacity-50"
            >
              <PlusIcon className="mr-1.5 inline h-4 w-4 align-[-2px]" />
              {t('picker.create', { name: query.trim() })}
            </button>
          )}
          {!loading && recentExercises.length > 0 && (
            <>
              <p className="px-4 pt-2 pb-1 text-xs font-semibold text-surface-400">{t('picker.recent')}</p>
              {recentExercises.map(renderRow)}
              <p className="px-4 pt-4 pb-1 text-xs font-semibold text-surface-400">{t('picker.all')}</p>
            </>
          )}
          {!loading && matchingExercises.map(renderRow)}
          {!loading && matchingExercises.length === 0 && !canCreate && (
            <p className="text-center text-surface-400 py-6">{t('picker.empty')}</p>
          )}
        </div>
        {selectedIds && (
          <div className="border-t border-surface-100 p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
            <Button className="w-full" onClick={onClose}>
              {t('picker.done', { count: selectedIds.length })}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
