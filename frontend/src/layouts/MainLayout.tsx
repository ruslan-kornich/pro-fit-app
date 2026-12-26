import { Outlet } from 'react-router-dom';
import BottomNavigation from '../components/BottomNavigation';
import InstallPrompt from '../components/InstallPrompt';
import ActiveWorkoutBar from '../features/workouts/ActiveWorkoutBar';
import WorkoutTimerEffects from '../features/workouts/timer/WorkoutTimerEffects';
import { ActiveWorkoutProvider, useActiveWorkout } from '../features/workouts/ActiveWorkoutContext';

function MainLayoutContent() {
  const { activeWorkout } = useActiveWorkout();
  const bottomPadding = activeWorkout ? '10.5rem' : '6.5rem';

  return (
    <div className="h-full flex flex-col pt-safe-top">
      <main
        className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain"
        style={{ paddingBottom: `calc(${bottomPadding} + env(safe-area-inset-bottom, 0px))` }}
      >
        <div className="max-w-lg mx-auto">
          <Outlet />
        </div>
      </main>
      <InstallPrompt />
      <ActiveWorkoutBar />
      <WorkoutTimerEffects />
      <BottomNavigation />
    </div>
  );
}

export default function MainLayout() {
  return (
    <ActiveWorkoutProvider>
      <MainLayoutContent />
    </ActiveWorkoutProvider>
  );
}
