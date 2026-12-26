import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import Card from '../components/Card';
import { useConfirm } from '../components/ConfirmDialog';
import Input from '../components/Input';
import Loading from '../components/Loading';
import { ChevronIcon, PlusIcon } from '../components/icons';
import { createWorkoutPlan, deleteWorkoutPlan, getWorkoutPlan, updateWorkoutPlan } from '../api/workoutPlans';
import ExercisePickerModal from '../features/workouts/ExercisePickerModal';
import { useExerciseName } from '../features/workouts/useExerciseName';
import { toast } from '../utils/toast';
import type { Exercise } from '../types/workouts';

const PLANS_PATH = '/workouts/plans';
const MAX_NAME_LENGTH = 100;
const MAX_EXERCISES = 50;

export default function WorkoutPlanEditorPage() {
  const { planId } = useParams<{ planId: string }>();
  const { t } = useTranslation('workouts');
  const navigate = useNavigate();
  const confirm = useConfirm();
  const exerciseName = useExerciseName();
  const [name, setName] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(Boolean(planId));
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    if (!planId) {
      return;
    }
    getWorkoutPlan(planId)
      .then((plan) => {
        setName(plan.name);
        setExercises(plan.exercises);
        setLoading(false);
      })
      .catch(() => {
        toast.error(t('errors.generic'));
        navigate(PLANS_PATH, { replace: true });
      });
  }, [planId, navigate, t]);

  const handleToggleExercise = (toggled: Exercise) => {
    const isSelected = exercises.some((exercise) => exercise.id === toggled.id);
    if (!isSelected && exercises.length >= MAX_EXERCISES) {
      toast.error(t('plans.tooManyExercises', { limit: MAX_EXERCISES }));
      return;
    }
    setExercises(
      isSelected ? exercises.filter((exercise) => exercise.id !== toggled.id) : [...exercises, toggled]
    );
  };

  const handleMoveUp = (index: number) => {
    const reordered = [...exercises];
    [reordered[index - 1], reordered[index]] = [reordered[index], reordered[index - 1]];
    setExercises(reordered);
  };

  const handleSave = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error(t('plans.nameRequired'));
      return;
    }
    if (exercises.length === 0) {
      toast.error(t('plans.exercisesRequired'));
      return;
    }
    setSaving(true);
    try {
      const payload = { name: trimmedName, exercise_ids: exercises.map((exercise) => exercise.id) };
      await (planId ? updateWorkoutPlan(planId, payload) : createWorkoutPlan(payload));
      navigate(PLANS_PATH, { replace: true });
    } catch {
      toast.error(t('errors.generic'));
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!planId) {
      return;
    }
    const confirmed = await confirm({
      title: t('plans.deleteDialog.title'),
      message: t('plans.deleteDialog.message'),
      confirmLabel: t('plans.delete'),
    });
    if (!confirmed) {
      return;
    }
    setSaving(true);
    try {
      await deleteWorkoutPlan(planId);
      navigate(PLANS_PATH, { replace: true });
    } catch {
      toast.error(t('errors.generic'));
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-4 flex justify-center items-center h-full">
        <Loading size="lg" />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4 animate-fade-in">
      <header className="pt-1 space-y-1">
        <Link to={PLANS_PATH} className="-ml-1 inline-flex min-h-[40px] items-center gap-1 text-sm text-primary-600 font-semibold">
          <ChevronIcon className="h-4 w-4 rotate-180" />
          {t('plans.title')}
        </Link>
        <h1 className="text-2xl font-bold text-surface-900 tracking-tight">
          {t(planId ? 'plans.edit' : 'plans.create')}
        </h1>
      </header>

      <Card>
        <Input
          id="plan-name"
          label={t('plans.name')}
          placeholder={t('plans.namePlaceholder')}
          value={name}
          maxLength={MAX_NAME_LENGTH}
          onChange={(event) => setName(event.target.value)}
        />
      </Card>

      {exercises.length > 0 && (
        <Card className="p-2">
          <ol>
            {exercises.map((exercise, index) => (
              <li key={exercise.id} className="flex items-center gap-1 pl-3">
                <span className="w-6 shrink-0 text-surface-500 tabular-nums">{index + 1}</span>
                <span className="flex-1 min-w-0 py-2 font-medium text-surface-800 break-words">{exerciseName(exercise)}</span>
                {index > 0 && (
                  <button
                    onClick={() => handleMoveUp(index)}
                    aria-label={t('plans.moveUp', { name: exerciseName(exercise) })}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-surface-500 hover:bg-surface-100"
                  >
                    <ChevronIcon className="h-4 w-4 -rotate-90" />
                  </button>
                )}
                <button
                  onClick={() => handleToggleExercise(exercise)}
                  aria-label={t('plans.removeExercise', { name: exerciseName(exercise) })}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-surface-500 hover:bg-red-50 hover:text-red-600 text-xl leading-none"
                >
                  ×
                </button>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <Button variant="outline" className="w-full" onClick={() => setPickerOpen(true)}>
        <PlusIcon className="h-5 w-5" />
        {t('plans.addExercises')}
      </Button>

      <p className="text-sm text-surface-500 text-center">{t('plans.hint')}</p>

      <Button className="w-full" size="lg" onClick={handleSave} loading={saving}>
        {t('plans.save')}
      </Button>

      {planId && (
        <button onClick={handleDelete} disabled={saving} className="w-full text-center text-sm text-red-600 font-semibold py-3">
          {t('plans.delete')}
        </button>
      )}

      <ExercisePickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={handleToggleExercise}
        selectedIds={exercises.map((exercise) => exercise.id)}
      />
    </div>
  );
}
