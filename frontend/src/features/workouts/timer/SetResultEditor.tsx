import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { WorkoutSet } from '../../../types/workouts';
import ValueStepper from './ValueStepper';

const WEIGHT_STEP_KG = 2.5;
const FIRST_REPS = 10;

export interface SetResultDraft {
  setId: string;
  reps: string;
  weight: string;
}

interface SetResultEditorProps {
  workoutSet: WorkoutSet;
  onChange: (draft: SetResultDraft) => void;
}

export default function SetResultEditor({ workoutSet, onChange }: SetResultEditorProps) {
  const { t } = useTranslation('workouts');
  const [draft, setDraft] = useState<SetResultDraft>({
    setId: workoutSet.id,
    reps: workoutSet.reps?.toString() ?? '',
    weight: workoutSet.weight_kg?.toString() ?? '',
  });

  const updateDraft = (changes: Partial<SetResultDraft>) => {
    const updatedDraft = { ...draft, ...changes };
    setDraft(updatedDraft);
    onChange(updatedDraft);
  };

  return (
    <div className="flex gap-3">
      <ValueStepper
        label={t('exercise.reps')}
        value={draft.reps}
        step={1}
        firstValue={FIRST_REPS}
        minimum={1}
        inputMode="numeric"
        decreaseLabel={t('timer.fewerReps')}
        increaseLabel={t('timer.moreReps')}
        onChange={(reps) => updateDraft({ reps })}
      />
      <ValueStepper
        label={t('exercise.weight')}
        value={draft.weight}
        step={WEIGHT_STEP_KG}
        firstValue={WEIGHT_STEP_KG}
        minimum={0}
        inputMode="decimal"
        decreaseLabel={t('timer.lessWeight')}
        increaseLabel={t('timer.moreWeight')}
        onChange={(weight) => updateDraft({ weight })}
      />
    </div>
  );
}
