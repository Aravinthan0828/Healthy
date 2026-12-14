import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { UIFeedbackProvider } from './components/UI';
import { AuthPages, AuthScreen } from './components/AuthPages';
import { DailyWelcomeModal } from './components/DailyWelcomeModal';
import { AppPageId, AppShell } from './components/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { DailyActivitiesPage } from './pages/DailyActivitiesPage';
import { WaterTrackerPage } from './pages/WaterTrackerPage';
import { ExerciseTrackerPage } from './pages/ExerciseTrackerPage';
import { NutritionPage } from './pages/NutritionPage';
import { SugarTrackerPage } from './pages/SugarTrackerPage';
import { SleepTrackerPage } from './pages/SleepTrackerPage';
import { HabitTrackerPage } from './pages/HabitTrackerPage';
import { BodyMeasurementsPage } from './pages/BodyMeasurementsPage';
import { ReportsPage } from './pages/ReportsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';

const AppRouter: React.FC = () => {
  const { user, loading } = useAuth();
  const [authScreen, setAuthScreen] = useState<AuthScreen>('login');
  const [activePage, setActivePage] = useState<AppPageId>('dashboard');

  if (loading) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center gap-3"
        style={{ backgroundColor: 'var(--hl-canvas)', color: 'var(--hl-text)' }}
      >
        <div
          className="h-10 w-10 rounded-2xl animate-spin border-4 border-t-transparent"
          style={{ borderColor: 'var(--hl-accent)', borderTopColor: 'transparent' }}
        />
        <div className="text-sm font-semibold">Loading Healthy Life...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthPages screen={authScreen} onNavigate={setAuthScreen} />;
  }

  return (
    <>
      <DailyWelcomeModal />
      <AppShell activePage={activePage} onSelectPage={setActivePage}>
        {activePage === 'dashboard' && <DashboardPage onNavigate={setActivePage} />}
        {activePage === 'activities' && <DailyActivitiesPage onNavigate={setActivePage} />}
        {activePage === 'water' && <WaterTrackerPage onNavigate={setActivePage} />}
        {activePage === 'exercise' && <ExerciseTrackerPage />}
        {activePage === 'nutrition' && <NutritionPage />}
        {activePage === 'sugar' && <SugarTrackerPage />}
        {activePage === 'sleep' && <SleepTrackerPage onNavigate={setActivePage} />}
        {activePage === 'habits' && <HabitTrackerPage />}
        {activePage === 'body' && <BodyMeasurementsPage />}
        {activePage === 'reports' && <ReportsPage />}
        {activePage === 'notifications' && <NotificationsPage />}
        {activePage === 'profile' && <ProfilePage />}
        {activePage === 'settings' && <SettingsPage />}
      </AppShell>
    </>
  );
};

export default function App() {
  return (
    <UIFeedbackProvider>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </UIFeedbackProvider>
  );
}
