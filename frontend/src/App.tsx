import { Routes, Route, Navigate } from 'react-router-dom';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useAuth } from './features/auth/AuthContext';
import { useLanguageSync } from './i18n/useLanguageSync';
import ProtectedRoute from './features/auth/ProtectedRoute';
import OnboardingRoute from './features/auth/OnboardingRoute';
import AuthLayout from './layouts/AuthLayout';
import MainLayout from './layouts/MainLayout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import OnboardingPage from './pages/OnboardingPage';
import DashboardPage from './pages/DashboardPage';
import AddFoodPage from './pages/AddFoodPage';
import HistoryPage from './pages/HistoryPage';
import ProfilePage from './pages/ProfilePage';
import RecommendationsPage from './pages/RecommendationsPage';
import StatisticsPage from './pages/StatisticsPage';
import WorkoutsPage from './pages/WorkoutsPage';
import WorkoutDetailPage from './pages/WorkoutDetailPage';
import WorkoutExercisePage from './pages/WorkoutExercisePage';
import PastWorkoutPage from './pages/PastWorkoutPage';
import HomeWorkoutsPage from './pages/HomeWorkoutsPage';
import WorkoutPlanEditorPage from './pages/WorkoutPlanEditorPage';
import WorkoutPlansPage from './pages/WorkoutPlansPage';
import WorkoutProgressPage from './pages/WorkoutProgressPage';

const UPDATE_INTERVAL = 60 * 60 * 1000;

export default function App() {
  const { isAuthenticated, loading } = useAuth();
  useLanguageSync();
  useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        setInterval(() => {
          registration.update();
        }, UPDATE_INTERVAL);
      }
    },
    onRegisterError(error) {
      console.error('SW registration error:', error);
    },
  });

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
        />
        <Route
          path="/register"
          element={isAuthenticated ? <Navigate to="/" replace /> : <RegisterPage />}
        />
      </Route>

      <Route
        path="/onboarding"
        element={
          <OnboardingRoute>
            <OnboardingPage />
          </OnboardingRoute>
        }
      />

      <Route
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<DashboardPage />} />
        <Route path="/add" element={<AddFoodPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/recommendations" element={<RecommendationsPage />} />
        <Route path="/statistics" element={<StatisticsPage />} />
        <Route path="/workouts" element={<WorkoutsPage />} />
        <Route path="/workouts/new" element={<PastWorkoutPage />} />
        <Route path="/workouts/home" element={<HomeWorkoutsPage />} />
        <Route path="/workouts/plans" element={<WorkoutPlansPage />} />
        <Route path="/workouts/plans/new" element={<WorkoutPlanEditorPage />} />
        <Route path="/workouts/plans/:planId" element={<WorkoutPlanEditorPage />} />
        <Route path="/workouts/progress" element={<WorkoutProgressPage />} />
        <Route path="/workouts/:workoutId" element={<WorkoutDetailPage />} />
        <Route path="/workouts/:workoutId/exercises/:workoutExerciseId" element={<WorkoutExercisePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
