import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  BarChart3,
  Bell,
  Calendar,
  CandyOff,
  CheckSquare,
  Droplets,
  Dumbbell,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Palette,
  Ruler,
  Settings,
  Smartphone,
  Sun,
  User,
  Utensils,
  X,
  BedDouble,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDefaultAvatar } from '../lib/theme';
import { AndroidAppModal } from './AndroidAppModal';
import { PWAInstallButton } from './PWAInstallButton';
import { BrandMark, ProgressRing, useUIFeedback } from './UI';

export type AppPageId =
  | 'dashboard'
  | 'activities'
  | 'water'
  | 'exercise'
  | 'nutrition'
  | 'sugar'
  | 'sleep'
  | 'habits'
  | 'body'
  | 'reports'
  | 'notifications'
  | 'profile'
  | 'settings';

export const NAV_ITEMS: Array<{
  id: AppPageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'Core' | 'Trackers' | 'Insights';
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Core' },
  { id: 'activities', label: 'Daily Activities', icon: Activity, group: 'Core' },
  { id: 'water', label: 'Water Tracker', icon: Droplets, group: 'Trackers' },
  { id: 'exercise', label: 'Exercise Tracker', icon: Dumbbell, group: 'Trackers' },
  { id: 'nutrition', label: 'Food & Nutrition', icon: Utensils, group: 'Trackers' },
  { id: 'sugar', label: 'Sugar Tracker', icon: CandyOff, group: 'Trackers' },
  { id: 'sleep', label: 'Sleep Tracker', icon: BedDouble, group: 'Trackers' },
  { id: 'habits', label: 'Habit Tracker', icon: CheckSquare, group: 'Trackers' },
  { id: 'body', label: 'Body Measurements', icon: Ruler, group: 'Trackers' },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3, group: 'Insights' },
  { id: 'notifications', label: 'Notifications', icon: Bell, group: 'Insights' },
  { id: 'profile', label: 'User Profile', icon: User, group: 'Insights' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'Insights' },
];

export const AppShell: React.FC<{
  activePage: AppPageId;
  onSelectPage: (p: AppPageId) => void;
  children: React.ReactNode;
}> = ({ activePage, onSelectPage, children }) => {
  const { user, summary, logout, updateProfile, selectedDate, setSelectedDate } = useAuth();
  const { notify, confirmAction } = useUIFeedback();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [androidModalOpen, setAndroidModalOpen] = useState(false);

  if (!user) return null;

  const avatar = user.profile_picture || getDefaultAvatar(user.gender, user.theme_preset);
  const currentItem = NAV_ITEMS.find((i) => i.id === activePage) || NAV_ITEMS[0];
  const completionPct = summary?.completionPct ?? 0;
  const streakDays = summary?.streakDays ?? 0;

  const handleToggleDark = async () => {
    try {
      await updateProfile({ dark_mode: !user.dark_mode });
    } catch (err: any) {
      notify(err.message || 'Could not update display mode.', 'error');
    }
  };

  const handleToggleTheme = async () => {
    try {
      const next = user.theme_preset === 'theme_a' ? 'theme_b' : 'theme_a';
      await updateProfile({ theme_preset: next });
      notify(next === 'theme_a' ? 'Switched to Theme A (Navy & Teal)' : 'Switched to Theme B (Pink & Lavender)');
    } catch (err: any) {
      notify(err.message || 'Could not switch theme.', 'error');
    }
  };

  const handleDownloadExcel = () => {
    window.location.href = '/api/excel/export';
    notify('Downloading your complete 10-sheet Excel workbook (.xlsx)...');
  };

  const handleLogout = async () => {
    const ok = await confirmAction({
      title: 'Sign out of Healthy Life?',
      message: 'All your logged entries are safely saved in your Excel workbook and synced to Google Sheets.',
      confirmLabel: 'Sign Out',
    });
    if (ok) await logout();
  };

  const mobileTabs: Array<{ id: AppPageId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'water', label: 'Water', icon: Droplets },
    { id: 'exercise', label: 'Exercise', icon: Dumbbell },
    { id: 'nutrition', label: 'Meals', icon: Utensils },
  ];

  return (
    <div
      className="hl-dashboard-bg min-h-screen flex"
      style={{
        color: 'var(--hl-text)',
      }}
    >
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:flex lg:w-[264px] lg:flex-col lg:fixed lg:inset-y-0 border-r backdrop-blur-md z-30"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--hl-surface) 92%, transparent)',
          borderColor: 'var(--hl-border)',
        }}
      >
        <div className="px-5 py-5 border-b flex items-center justify-between gap-2" style={{ borderColor: 'var(--hl-border)' }}>
          <button
            type="button"
            onClick={() => onSelectPage('dashboard')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 group"
          >
            <BrandMark size={34} />
            <span className="font-display text-lg font-extrabold tracking-tight group-hover:opacity-90 transition-opacity">
              Healthy Life
            </span>
          </button>
          <button
            type="button"
            onClick={handleToggleTheme}
            title="Switch Theme A / Theme B"
            className="h-9 w-9 rounded-xl border flex items-center justify-center transition-transform duration-150 hover:scale-105 shrink-0"
            style={{ borderColor: 'var(--hl-border)', color: 'var(--hl-accent)', backgroundColor: 'var(--hl-soft)' }}
          >
            <Palette className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 hl-scroll-hide">
          {(['Core', 'Trackers', 'Insights'] as const).map((group) => (
            <div key={group}>
              <div
                className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider"
                style={{ color: 'var(--hl-text-muted)' }}
              >
                {group}
              </div>
              <div className="space-y-1">
                {NAV_ITEMS.filter((n) => n.group === group).map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectPage(item.id)}
                      className={`w-full min-h-[40px] flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-150 ${
                        active ? 'text-white shadow-sm' : 'hover:translate-x-0.5'
                      }`}
                      style={{
                        background: active ? 'var(--hl-gradient)' : 'transparent',
                        color: active ? '#ffffff' : 'var(--hl-text)',
                        boxShadow: active
                          ? '0 8px 18px -8px color-mix(in srgb, var(--hl-accent) 60%, transparent)'
                          : undefined,
                      }}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t space-y-3" style={{ borderColor: 'var(--hl-border)' }}>
          <button
            type="button"
            onClick={() => onSelectPage('dashboard')}
            className="w-full flex items-center gap-3 rounded-2xl border p-2.5 text-left transition-colors hover:opacity-95"
            style={{
              backgroundImage:
                'radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--hl-accent) 16%, transparent), transparent 70%)',
              backgroundColor: 'var(--hl-soft)',
              borderColor: 'var(--hl-soft-border)',
            }}
          >
            <ProgressRing
              percent={completionPct}
              size={44}
              strokeWidth={4.5}
              label={`${completionPct}%`}
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold truncate">Daily Readiness</div>
              <div className="text-[11px] tabular-nums truncate" style={{ color: 'var(--hl-text-muted)' }}>
                {streakDays}-day streak · {selectedDate}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectPage('profile')}
            className="w-full flex items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:opacity-90"
            style={{ backgroundColor: 'var(--hl-surface-muted)' }}
          >
            <img
              src={avatar}
              alt={user.full_name}
              referrerPolicy="no-referrer"
              className="h-10 w-10 rounded-xl object-cover shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold truncate">{user.full_name}</div>
              <div className="text-xs truncate" style={{ color: 'var(--hl-text-muted)' }}>
                {user.timezone}
              </div>
            </div>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAndroidModalOpen(true)}
              className="min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              style={{ background: 'var(--hl-gradient)' }}
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              Android APK
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition-colors hover:opacity-80"
              style={{ borderColor: 'var(--hl-border)', color: 'var(--hl-text-muted)' }}
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Viewport */}
      <div className="flex-1 lg:pl-[264px] flex flex-col min-w-0">
        {/* Top Bar (Compact 52px on mobile, clean workspace bar on desktop) */}
        <header
          className="sticky top-0 z-20 h-[52px] sm:h-14 border-b backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--hl-surface) 88%, transparent)',
            borderColor: 'var(--hl-border)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border shrink-0"
              style={{ borderColor: 'var(--hl-border)' }}
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="font-display text-base sm:text-lg font-bold truncate">
              {currentItem.label}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="hidden sm:flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5"
              style={{
                borderColor: 'var(--hl-border)',
                backgroundColor: 'var(--hl-canvas)',
              }}
            >
              <Calendar className="w-3.5 h-3.5 opacity-70" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                aria-label="Active tracking date"
                className="bg-transparent text-xs font-semibold tabular-nums outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleDownloadExcel}
              title="Download 10-Sheet Excel Workbook"
              className="hidden md:inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 hover:opacity-90"
              style={{
                borderColor: 'var(--hl-border)',
                backgroundColor: 'var(--hl-surface)',
              }}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" style={{ color: 'var(--hl-secondary)' }} />
              Excel (.xlsx)
            </button>

            <button
              type="button"
              onClick={() => setAndroidModalOpen(true)}
              title="Download Android App / APK"
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity whitespace-nowrap shrink-0 hover:opacity-90"
              style={{ background: 'var(--hl-gradient)' }}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Get APK
            </button>

            <button
              type="button"
              onClick={handleToggleDark}
              aria-label="Toggle light/dark mode"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border transition-colors hover:opacity-80"
              style={{ borderColor: 'var(--hl-border)' }}
            >
              {user.dark_mode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>
          </div>
        </header>

        {/* Mobile Date Picker Bar (compact inline strip inside scrollable content, not fixed) */}
        <div className="sm:hidden px-4 pt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--hl-text-muted)' }}>
            <Calendar className="w-3.5 h-3.5" />
            <span>Active date:</span>
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            className="min-h-[38px] rounded-xl border px-3 py-1 text-xs font-semibold tabular-nums"
            style={{
              borderColor: 'var(--hl-border)',
              backgroundColor: 'var(--hl-surface)',
            }}
          />
        </div>

        {/* Page Body */}
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-5 sm:py-6 pb-24 lg:pb-10">
          <motion.div
            key={activePage}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (56px + 52px header = 108px <= 15% cap) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 border-t backdrop-blur-md grid grid-cols-5 items-center"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--hl-surface) 92%, transparent)',
          borderColor: 'var(--hl-border)',
        }}
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activePage === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectPage(tab.id)}
              className="relative h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors"
              style={{ color: active ? 'var(--hl-accent)' : 'var(--hl-text-muted)' }}
            >
              {active && (
                <span
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-b-full"
                  style={{ background: 'var(--hl-gradient)' }}
                />
              )}
              <Icon className="w-5 h-5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold"
          style={{ color: 'var(--hl-text-muted)' }}
        >
          <Menu className="w-5 h-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile / Tablet Slide-Over Drawer for all 13 pages */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex justify-end"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-80 max-w-[88vw] h-full overflow-y-auto p-5 flex flex-col gap-4 border-l"
            style={{
              backgroundColor: 'var(--hl-surface)',
              borderColor: 'var(--hl-border)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--hl-border)' }}>
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={avatar}
                  alt={user.full_name}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-display text-sm font-extrabold truncate">{user.full_name}</div>
                  <div className="text-[11px] truncate" style={{ color: 'var(--hl-text-muted)' }}>
                    {user.timezone}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border shrink-0"
                style={{ borderColor: 'var(--hl-border)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4">
              {(['Core', 'Trackers', 'Insights'] as const).map((group) => (
                <div key={group} className="space-y-1">
                  <div className="px-2 text-[11px] font-semibold" style={{ color: 'var(--hl-text-muted)' }}>
                    {group}
                  </div>
                  {NAV_ITEMS.filter((n) => n.group === group).map((item) => {
                    const Icon = item.icon;
                    const active = activePage === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectPage(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full min-h-[44px] flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium ${
                          active ? 'text-white' : ''
                        }`}
                        style={{
                          background: active ? 'var(--hl-gradient)' : 'transparent',
                        }}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="pt-3 border-t space-y-2" style={{ borderColor: 'var(--hl-border)' }}>
              <button
                type="button"
                onClick={handleToggleTheme}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border text-xs font-semibold"
                style={{ borderColor: 'var(--hl-border)' }}
              >
                <Palette className="w-4 h-4" />
                Switch Theme ({user.theme_preset === 'theme_a' ? 'Navy/Teal' : 'Pink/Purple'})
              </button>
              <button
                type="button"
                onClick={handleDownloadExcel}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border text-xs font-semibold"
                style={{ borderColor: 'var(--hl-border)' }}
              >
                <FileSpreadsheet className="w-4 h-4" />
                Download Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAndroidModalOpen(true);
                }}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl text-white text-xs font-semibold"
                style={{ background: 'var(--hl-gradient)' }}
              >
                <Smartphone className="w-4 h-4" />
                Download Android APK / App
              </button>
              <PWAInstallButton />
              <button
                type="button"
                onClick={handleLogout}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      <AndroidAppModal open={androidModalOpen} onClose={() => setAndroidModalOpen(false)} />
    </div>
  );
};
