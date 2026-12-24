import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import Card from '../components/Card';
import { ChevronIcon, PlusIcon } from '../components/icons';
import { createPastWorkout } from '../api/workouts';
import ExercisePickerModal from '../features/workouts/ExercisePickerModal';
import { parseRepsInput, parseWeightInput } from '../features/workouts/formatters';
import { useExerciseName } from '../features/workouts/useExerciseName';
import { toast } from '../utils/toast';
import type { Exercise, PastWorkoutSetInput } from '../types/workouts';

interface DraftSet {
  key: number;
  reps: string;
  weight: string;
}

interface DraftExercise {
  key: number;
  exercise: Exercise;
  sets: DraftSet[];
}

function todayInputValue(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export default function PastWorkoutPage() {
  const { t } = useTranslation('workouts');
  const navigate = useNavigate();
  const exerciseName = useExerciseName();
  const nextKeyRef = useRef(0);
  const [date, setDate] = useState(todayInputValue);
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('19:00');
  const [note, setNote] = useState('');
  const [draftExercises, setDraftExercises] = useState<DraftExercise[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const nextKey = () => {
    nextKeyRef.current += 1;
    return nextKeyRef.current;
  };

  const handleSelectExercise = (exercise: Exercise) => {
    setPickerOpen(false);
    setDraftExercises((current) => [
      ...current,
      { key: nextKey(), exercise, sets: [{ key: nextKey(), reps: '', weight: '' }] },
    ]);
  };

  const updateDraftExercise = (exerciseKey: number, update: (draft: DraftExercise) => DraftExercise | null) => {
    setDraftExercises((current) =>
      current.flatMap((draft) => {
        if (draft.key !== exerciseKey) {
          return [draft];
        }
        const updated = update(draft);
        return updated ? [updated] : [];
      })
    );
  };

  const handleSetChange = (exerciseKey: number, setKey: number, field: 'reps' | 'weight', value: string) =>
    updateDraftExercise(exerciseKey, (draft) => ({
      ...draft,
      sets: draft.sets.map((draftSet) => (draftSet.key === setKey ? { ...draftSet, [field]: value } : draftSet)),
    }));

  const handleAddSet = (exerciseKey: number) =>
    updateDraftExercise(exerciseKey, (draft) => {
      const previousWeight = draft.sets[draft.sets.length - 1]?.weight ?? '';
      return { ...draft, sets: [...draft.sets, { key: nextKey(), reps: '', weight: previousWeight }] };
    });

  const handleRemoveSet = (exerciseKey: number, setKey: number) =>
    updateDraftExercise(exerciseKey, (draft) => {
      const remainingSets = draft.sets.filter((draftSet) => draftSet.key !== setKey);
      return remainingSets.length > 0 ? { ...draft, sets: remainingSets } : null;
    });

  const handleSave = async () => {
    const startedAt = new Date(`${date}T${startTime}`);
    const finishedAt = new Date(`${date}T${endTime}`);
    if (Number.isNaN(startedAt.getTime()) || finishedAt <= startedAt) {
      toast.error(t('past.invalidTime'));
      return;
    }
    if (draftExercises.length === 0) {
      toast.error(t('past.noExercises'));
      return;
    }

    const exercisesPayload: { exercise_id: string; sets: PastWorkoutSetInput[] }[] = [];
    for (const draft of draftExercises) {
      const sets: PastWorkoutSetInput[] = [];
      for (const draftSet of draft.sets) {
        const reps = parseRepsInput(draftSet.reps);
        const weight = parseWeightInput(draftSet.weight);
        if (reps === undefined || weight === undefined) {
          toast.error(t('past.invalidSets'));
          return;
        }
        sets.push({ reps, weight_kg: weight });
      }
      exercisesPayload.push({ exercise_id: draft.exercise.id, sets });
    }

    setSaving(true);
    try {
      const created = await createPastWorkout({
        started_at: startedAt.toISOString(),
        finished_at: finishedAt.toISOString(),
        note: note.trim() || null,
        exercises: exercisesPayload,
      });
      navigate(`/workouts/${created.id}`, { replace: true });
    } catch {
      toast.error(t('errors.generic'));
    } finally {
      setSaving(false);
    }
  };

  const inputClassName = 'mt-1 w-full px-3 py-2 rounded-[12px] border border-surface-200 text-surface-900';

  return (
    <div className="p-4 space-y-4 animate-fade-in">
      <header className="pt-1 space-y-1">
        <Link to="/workouts" className="-ml-1 inline-flex min-h-[40px] items-center gap-1 text-sm text-primary-600 font-semibold">
          <ChevronIcon className="h-4 w-4 rotate-180" />
          {t('detail.back')}
        </Link>
        <h1 className="text-2xl font-bold text-surface-900 tracking-tight">{t('past.title')}</h1>
      </header>

      <Card className="grid grid-cols-3 gap-3">
        <label className="col-span-3 text-sm text-surface-500">
          {t('past.date')}
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className={inputClassName} />
        </label>
        <label className="col-span-3 sm:col-span-1 text-sm text-surface-500">
          {t('past.startTime')}
          <input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} className={inputClassName} />
        </label>
        <label className="col-span-3 sm:col-span-1 text-sm text-surface-500">
          {t('past.endTime')}
          <input type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} className={inputClassName} />
        </label>
      </Card>

      {draftExercises.map((draft) => (
        <Card key={draft.key} className="space-y-2">
          <p className="font-semibold text-surface-900">{exerciseName(draft.exercise)}</p>
          {draft.sets.map((draftSet, index) => (
            <div key={draftSet.key} className="flex items-center gap-2">
              <span className="text-surface-400 w-6">{index + 1}.</span>
              <input
                inputMode="numeric"
                placeholder={t('exercise.reps')}
                value={draftSet.reps}
                onChange={(event) => handleSetChange(draft.key, draftSet.key, 'reps', event.target.value)}
                className="flex-1 min-w-0 px-3 py-2 rounded-[12px] border border-surface-200"
              />
              <input
                inputMode="decimal"
                placeholder={t('exercise.weight')}
                value={draftSet.weight}
                onChange={(event) => handleSetChange(draft.key, draftSet.key, 'weight', event.target.value)}
                className="flex-1 min-w-0 px-3 py-2 rounded-[12px] border border-surface-200"
              />
              <button
                onClick={() => handleRemoveSet(draft.key, draftSet.key)}
                aria-label="remove"
                className="text-surface-300 hover:text-red-500 text-xl leading-none px-1"
              >
                ×
              </button>
            </div>
          ))}
          <button onClick={() => handleAddSet(draft.key)} className="text-sm text-primary-600 font-semibold">
            <PlusIcon className="mr-1.5 inline h-4 w-4 align-[-2px]" />
            {t('past.addSet')}
          </button>
        </Card>
      ))}

      <Button variant="outline" className="w-full" onClick={() => setPickerOpen(true)}>
        <PlusIcon className="mr-1.5 inline h-4 w-4 align-[-2px]" />
        {t('past.addExercise')}
      </Button>

      <Card>
        <label className="block text-sm text-surface-500">
          {t('past.note')}
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={500}
            rows={2}
            className={inputClassName}
          />
        </label>
      </Card>

      <Button className="w-full" size="lg" onClick={handleSave} loading={saving}>
        {t('past.save')}
      </Button>

      <ExercisePickerModal isOpen={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={handleSelectExercise} />
    </div>
  );
}
