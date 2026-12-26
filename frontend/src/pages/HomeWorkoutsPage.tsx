import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import Card from '../components/Card';
import { ChevronIcon } from '../components/icons';
import { listExercises } from '../api/workouts';
import { EXERCISE_ANIMATIONS } from '../features/workouts/animation/exerciseAnimations';
import { HOME_PROGRAMS } from '../features/workouts/homePrograms';
import { useStartWorkout } from '../features/workouts/useStartWorkout';
import { toast } from '../utils/toast';

const ExerciseAnimation = lazy(() => import('../features/workouts/animation/ExerciseAnimation'));

export default function HomeWorkoutsPage() {
  const { t } = useTranslation('workouts');
  const { start, starting, activeWorkout } = useStartWorkout();
  const [selectedKey, setSelectedKey] = useState(HOME_PROGRAMS[0].key);
  const [previewExercise, setPreviewExercise] = useState(HOME_PROGRAMS[0].exercises[0]);
  const [preparing, setPreparing] = useState(false);

  const selectedProgram = HOME_PROGRAMS.find((program) => program.key === selectedKey) ?? HOME_PROGRAMS[0];

  const handleSelectProgram = (programKey: string) => {
    setSelectedKey(programKey);
    setPreviewExercise((HOME_PROGRAMS.find((program) => program.key === programKey) ?? HOME_PROGRAMS[0]).exercises[0]);
  };

  const handleStart = async () => {
    if (activeWorkout) {
      await start();
      return;
    }
    setPreparing(true);
    try {
      const catalog = (await listExercises()).filter((exercise) => !exercise.is_custom);
      const idByName = new Map(catalog.map((exercise) => [exercise.name, exercise.id]));
      await start({ exercise_ids: selectedProgram.exercises.flatMap((name) => idByName.get(name) ?? []) });
    } catch {
      toast.error(t('errors.generic'));
    } finally {
      setPreparing(false);
    }
  };

  return (
    <div className="p-4 space-y-4 animate-fade-in">
      <header className="pt-1 space-y-1">
        <Link to="/workouts" className="-ml-1 inline-flex min-h-[40px] items-center gap-1 text-sm text-primary-600 font-semibold">
          <ChevronIcon className="h-4 w-4 rotate-180" />
          {t('title')}
        </Link>
        <h1 className="text-2xl font-bold text-surface-900 tracking-tight">{t('home.title')}</h1>
        <p className="text-surface-500 text-sm">{t('home.subtitle')}</p>
      </header>

      <div className="grid grid-cols-2 gap-2">
        {HOME_PROGRAMS.map(({ icon: ProgramIcon, ...program }) => (
          <button
            key={program.key}
            onClick={() => handleSelectProgram(program.key)}
            aria-pressed={program.key === selectedKey}
            className={`flex items-center gap-2.5 px-3.5 py-3.5 rounded-[20px] text-left text-sm font-semibold shadow-card transition-[transform,background-color,color] duration-500 ease-spring active:scale-95 active:duration-100 ${
              program.key === selectedKey
                ? 'bg-primary-600 text-white'
                : 'bg-white text-surface-800'
            }`}
          >
            <ProgramIcon className={`h-7 w-7 ${program.key === selectedKey ? 'text-white' : 'text-primary-600'}`} />
            {t(`home.programs.${program.key}`)}
          </button>
        ))}
      </div>

      <Suspense fallback={<div className="h-80 rounded-card bg-surface-100" />}>
        <ExerciseAnimation key={previewExercise} definition={EXERCISE_ANIMATIONS[previewExercise]} />
      </Suspense>

      <Card className="p-2">
        {selectedProgram.exercises.map((name, index) => (
          <button
            key={name}
            onClick={() => setPreviewExercise(name)}
            aria-pressed={name === previewExercise}
            className={`w-full flex gap-3 px-3 py-3 rounded-[18px] text-left font-medium transition-colors ${
              name === previewExercise ? 'bg-primary-50 text-primary-700' : 'text-surface-800'
            }`}
          >
            <span className="text-surface-400 tabular-nums">{index + 1}</span>
            {t(`catalog.${name}`)}
          </button>
        ))}
      </Card>

      <p className="text-sm text-surface-500 text-center">{t('home.hint')}</p>

      <Button className="w-full" size="lg" onClick={handleStart} loading={starting || preparing}>
        {activeWorkout ? t('continue') : t('start')}
      </Button>
    </div>
  );
}
