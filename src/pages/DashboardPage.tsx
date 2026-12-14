import React, { useEffect, useState } from 'react';
import {
  Apple,
  BedDouble,
  CandyOff,
  CheckCircle2,
  Droplets,
  Flame,
  Footprints,
  Plus,
  RefreshCw,
  Salad,
  Trophy,
  Utensils,
} from 'lucide-react';
import {
  DAILY_MOTIVATIONS,
  DashboardSummary,
  HEALTHY_INDIAN_MEAL_IDEAS,
} from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { THEME_IMAGES } from '../lib/theme';
import {
  Card,
  ConcentricWellnessRings,
  DateRibbon,
  SegmentedMacroRing,
  useUIFeedback,
} from '../components/UI';
import { AppPageId } from '../components/AppShell';

export const DashboardPage: React.FC<{ onNavigate: (p: AppPageId) => void }> = ({
  onNavigate,
}) => {
  const { user, summary, selectedDate, setSelectedDate, refreshDashboard } = useAuth();
  const { notify } = useUIFeedback();
  const [weeklyTrend, setWeeklyTrend] = useState<DashboardSummary[]>([]);
  const [quickBusy, setQuickBusy] = useState(false);
  const [mealIdeaIdx, setMealIdeaIdx] = useState(() => new Date().getDate() % HEALTHY_INDIAN_MEAL_IDEAS.length);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiFetch<{ days: DashboardSummary[] }>(
          `/api/reports?range=weekly&date=${encodeURIComponent(selectedDate)}`
        );
        if (active) setWeeklyTrend(res.days || []);
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedDate, summary?.completionPct]);

  if (!user) return null;

  const s = summary || {
    date: selectedDate,
    completionPct: 0,
    waterMl: 0,
    waterGoalMl: Math.round(user.goals.waterLitres * 1000),
    exerciseMin: 0,
    exerciseGoalMin: user.goals.exerciseMinutes,
    caloriesIn: 0,
    caloriesBurned: 0,
    proteinG: 0,
    carbsG: 0,
    fatG: 0,
    fibreG: 0,
    fruitServings: 0,
    vegServings: 0,
    sleepMin: 0,
    addedSugarG: 0,
    naturalSugarG: 0,
    sugarFreeDay: false,
    mealsStatus: { breakfast: false, lunch: false, dinner: false },
    habitsDone: 0,
    habitsTotal: 15,
    latestWeightKg: null,
    streakDays: 0,
    weeklyChallengeProgress: 0,
  };

  const tz = user.timezone || 'Asia/Kolkata';
  const readableDate = new Intl.DateTimeFormat('en-IN', {
    timeZone: tz,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${selectedDate}T12:00:00Z`));

  const hourInTz = Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      hour: '2-digit',
      hour12: false,
    }).format(new Date())
  );
  const greeting =
    hourInTz < 12 ? 'Good morning' : hourInTz < 17 ? 'Good afternoon' : 'Good evening';

  const firstName = user.full_name.split(' ')[0] || user.full_name;
  const heroImg = THEME_IMAGES[user.theme_preset].hero;
  const sleepHours = (s.sleepMin / 60).toFixed(1);

  const dayIndex = Math.abs(
    selectedDate.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  );
  const dailyMessage =
    DAILY_MOTIVATIONS[dayIndex % DAILY_MOTIVATIONS.length].quote;
  const currentMealIdea = HEALTHY_INDIAN_MEAL_IDEAS[mealIdeaIdx % HEALTHY_INDIAN_MEAL_IDEAS.length];
  const mealThumb =
    currentMealIdea.meal === 'Breakfast'
      ? THEME_IMAGES[user.theme_preset].breakfast
      : THEME_IMAGES[user.theme_preset].lunch;

  const getCurrentHhmm = () =>
    new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());

  const quickAddWater = async (ml: number) => {
    setQuickBusy(true);
    try {
      await apiFetch('/api/records/Water_Tracking', {
        method: 'POST',
        body: JSON.stringify({
          date: selectedDate,
          amount_ml: ml,
          time: getCurrentHhmm(),
          goal_litres: user.goals.waterLitres,
          notes: 'Quick add from Dashboard',
        }),
      });
      await refreshDashboard();
      notify(`+${ml} ml water logged!`);
    } catch (err: any) {
      notify(err.message || 'Could not log water.', 'error');
    } finally {
      setQuickBusy(false);
    }
  };

  const quickAddWalk = async () => {
    setQuickBusy(true);
    try {
      const start = getCurrentHhmm();
      const [h, m] = start.split(':').map(Number);
      const endMins = (h * 60 + m + 15) % (24 * 60);
      const end = `${String(Math.floor(endMins / 60)).padStart(2, '0')}:${String(endMins % 60).padStart(2, '0')}`;

      await apiFetch('/api/records/Exercise_Tracking', {
        method: 'POST',
        body: JSON.stringify({
          date: selectedDate,
          activity_name: 'Walking',
          category: 'Walking',
          start_time: start,
          end_time: end,
          duration_min: 15,
          intensity: 'Moderate',
          calories_est: 65,
          notes: 'Quick 15 min walk from Dashboard',
        }),
      });
      await refreshDashboard();
      notify('+15 min Walking logged!');
    } catch (err: any) {
      notify(err.message || 'Could not log walk.', 'error');
    } finally {
      setQuickBusy(false);
    }
  };

  const macroTotal = Math.max(1, s.proteinG + s.carbsG + s.fatG);
  const proteinPct = Math.round((s.proteinG / macroTotal) * 100);
  const carbsPct = Math.round((s.carbsG / macroTotal) * 100);
  const fatPct = Math.max(0, 100 - proteinPct - carbsPct);

  const exercisePct = Math.min(
    100,
    Math.round((s.exerciseMin / Math.max(1, s.exerciseGoalMin)) * 100)
  );
  const habitPct =
    s.habitsTotal > 0 ? Math.round((s.habitsDone / s.habitsTotal) * 100) : 0;

  const waterPct = Math.min(
    100,
    Math.round((s.waterMl / Math.max(1, s.waterGoalMl)) * 100)
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Interactive 7-Day Date Strip */}
      <DateRibbon
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        timezone={tz}
      />

      {/* Top Hero Split: Bold Gradient Theme Hero + Concentric Rings + Gender Wellness Visual */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
        <div className="lg:col-span-7 hl-hero-gradient rounded-3xl p-5 sm:p-7 text-white flex flex-col justify-between gap-5">
          <svg
            aria-hidden="true"
            viewBox="0 0 360 180"
            className="pointer-events-none absolute right-0 top-0 h-full w-80 opacity-[0.16]"
          >
            <circle cx="300" cy="24" r="118" fill="none" stroke="#ffffff" strokeWidth="1.5" />
            <circle cx="300" cy="24" r="84" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="6 6" />
            <path d="M0 150 Q 90 105, 180 140 T 360 112" fill="none" stroke="#ffffff" strokeWidth="1.25" />
          </svg>

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="min-w-0">
              <p className="text-xs font-medium text-white/85">
                {readableDate} · {tz}
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-balance text-white">
                {greeting}, {firstName}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed max-w-xl text-white/90">
                {dailyMessage}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-white">
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-300" />
                  <span className="tabular-nums">{s.streakDays}-day streak</span>
                </span>
                <span className="tabular-nums text-white/85">
                  Weekly challenge: {s.weeklyChallengeProgress}%
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 rounded-3xl bg-black/20 border border-white/15 px-4 py-3 backdrop-blur-sm">
              <ConcentricWellnessRings
                waterPct={waterPct}
                exercisePct={exercisePct}
                habitsPct={habitPct}
                overallPct={s.completionPct}
                size={130}
                inverted
              />
              <div className="space-y-1.5 text-[11px] font-semibold tabular-nums text-white">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-sky-300 shrink-0" />
                  <span>Water {waterPct}%</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-white shrink-0" />
                  <span>Move {exercisePct}%</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-300 shrink-0" />
                  <span>Habits {habitPct}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick-Add Action Strip */}
          <div className="relative z-10 pt-4 border-t border-white/20">
            <div className="text-xs font-semibold mb-2.5 text-white/85">
              One-Tap Quick Actions
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={quickBusy}
                onClick={() => quickAddWater(250)}
                className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-white text-slate-900 px-3.5 py-2 text-xs font-bold shadow-sm transition-colors hover:bg-slate-100 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                250 ml Water
              </button>
              <button
                type="button"
                disabled={quickBusy}
                onClick={() => quickAddWater(500)}
                className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-white px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap backdrop-blur-sm"
              >
                <Droplets className="w-3.5 h-3.5" />
                +500 ml
              </button>
              <button
                type="button"
                disabled={quickBusy}
                onClick={quickAddWalk}
                className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-white px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap backdrop-blur-sm"
              >
                <Footprints className="w-3.5 h-3.5" />
                +15m Walk
              </button>
              <button
                type="button"
                onClick={() => onNavigate('nutrition')}
                className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-white px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap backdrop-blur-sm"
              >
                <Utensils className="w-3.5 h-3.5" />
                Add Meal
              </button>
              <button
                type="button"
                onClick={() => onNavigate('habits')}
                className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-white px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap backdrop-blur-sm"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Habits ({s.habitsDone}/{s.habitsTotal})
              </button>
            </div>
          </div>
        </div>

        {/* Gender-Adaptive Wellness Spotlight Image Card */}
        <div
          className="lg:col-span-5 relative rounded-3xl border overflow-hidden min-h-[240px] sm:min-h-[270px] hl-card-sculpt"
          style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-surface-muted)' }}
        >
          <img
            src={heroImg}
            alt="Personalized fitness focus"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover lg:absolute lg:inset-0"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />
          <div className="relative lg:absolute lg:inset-x-0 lg:bottom-0 p-5 sm:p-6 text-white flex items-end justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-white/80">
                Today&apos;s Movement Target
              </div>
              <div className="mt-1 text-xl sm:text-2xl font-extrabold tabular-nums">
                {s.exerciseMin} / {s.exerciseGoalMin} min
              </div>
              <div className="mt-2 h-1.5 w-full max-w-[200px] rounded-full bg-white/25 overflow-hidden">
                <div
                  className="h-full rounded-full bg-white transition-all duration-500"
                  style={{ width: `${exercisePct}%` }}
                />
              </div>
              <div className="mt-1.5 text-xs text-white/85 tabular-nums">
                {s.caloriesBurned} kcal est. burned · {exercisePct}% of target
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('exercise')}
              className="min-h-[44px] rounded-xl bg-white text-slate-900 px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0 hover:bg-slate-100 transition-colors"
            >
              Start Session
            </button>
          </div>
        </div>
      </div>

      {/* Core Metric Grid (4 primary interactive daily KPIs) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('water')}
          className="text-left rounded-3xl border p-5 md:p-6 backdrop-blur-sm hl-card-sculpt hl-card-hover relative overflow-hidden transition-all"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--hl-surface) 93%, transparent)',
            borderColor: 'var(--hl-border)',
          }}
        >
          <svg aria-hidden="true" viewBox="0 0 220 44" className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-11 opacity-[0.13]">
            <path d="M0 24 Q 55 4, 110 24 T 220 24 L 220 44 L 0 44 Z" fill="var(--hl-accent)" />
          </svg>
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold" style={{ color: 'var(--hl-text-muted)' }}>
                Water Consumption
              </span>
              <span
                className="h-8 w-8 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: 'var(--hl-soft)' }}
              >
                <Droplets className="w-4 h-4" style={{ color: 'var(--hl-accent)' }} />
              </span>
            </div>
            <div className="mt-2 text-2xl font-extrabold tabular-nums">
              {(s.waterMl / 1000).toFixed(2)}{' '}
              <span className="text-sm font-medium opacity-70">/ {user.goals.waterLitres} L</span>
            </div>
            <div className="mt-3 h-2 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--hl-ring-track)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${waterPct}%`,
                  background: 'var(--hl-gradient)',
                }}
              />
            </div>
            <div className="mt-2 text-xs tabular-nums" style={{ color: 'var(--hl-text-muted)' }}>
              Remaining: {Math.max(0, s.waterGoalMl - s.waterMl)} ml
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('nutrition')}
          className="text-left rounded-3xl border p-5 md:p-6 backdrop-blur-sm hl-card-sculpt hl-card-hover relative overflow-hidden transition-all"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--hl-surface) 93%, transparent)',
            borderColor: 'var(--hl-border)',
          }}
        >
          <svg aria-hidden="true" viewBox="0 0 220 44" className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-11 opacity-[0.13]">
            <path d="M0 28 Q 60 8, 120 26 T 220 18 L 220 44 L 0 44 Z" fill="var(--hl-secondary)" />
          </svg>
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold" style={{ color: 'var(--hl-text-muted)' }}>
                Protein Intake
              </span>
              <span
                className="h-8 w-8 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: 'var(--hl-soft)' }}
              >
                <Utensils className="w-4 h-4" style={{ color: 'var(--hl-secondary)' }} />
              </span>
            </div>
            <div className="mt-2 text-2xl font-extrabold tabular-nums">
              {s.proteinG}g{' '}
              <span className="text-sm font-medium opacity-70">/ {user.goals.proteinGrams}g</span>
            </div>
            <div className="mt-3 h-2 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--hl-ring-track)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, (s.proteinG / Math.max(1, user.goals.proteinGrams)) * 100)}%`,
                  backgroundColor: 'var(--hl-secondary)',
                }}
              />
            </div>
            <div className="mt-2 text-xs tabular-nums" style={{ color: 'var(--hl-text-muted)' }}>
              Est. energy: {s.caloriesIn} / {user.goals.caloriesTarget} kcal
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('nutrition')}
          className="text-left rounded-3xl border p-5 md:p-6 backdrop-blur-sm hl-card-sculpt hl-card-hover relative overflow-hidden transition-all"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--hl-surface) 93%, transparent)',
            borderColor: 'var(--hl-border)',
          }}
        >
          <svg aria-hidden="true" viewBox="0 0 220 44" className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-11 opacity-[0.13]">
            <path d="M0 20 Q 50 36, 110 18 T 220 26 L 220 44 L 0 44 Z" fill="#10b981" />
          </svg>
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold" style={{ color: 'var(--hl-text-muted)' }}>
                Fruits &amp; Vegetables
              </span>
              <span className="h-8 w-8 rounded-xl flex items-center justify-center bg-emerald-500/12">
                <Salad className="w-4 h-4 text-emerald-600" />
              </span>
            </div>
            <div className="mt-2 text-2xl font-extrabold tabular-nums">
              {s.fruitServings}F · {s.vegServings}V
              <span className="text-xs font-medium opacity-70 ml-1.5">
                / {user.goals.fruitServings}F · {user.goals.vegServings}V
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--hl-ring-track)' }}>
                <div
                  className="h-full rounded-full bg-amber-500 transition-all duration-500"
                  style={{ width: `${Math.min(100, (s.fruitServings / Math.max(1, user.goals.fruitServings)) * 100)}%` }}
                />
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--hl-ring-track)' }}>
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                  style={{ width: `${Math.min(100, (s.vegServings / Math.max(1, user.goals.vegServings)) * 100)}%` }}
                />
              </div>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-xs" style={{ color: 'var(--hl-text-muted)' }}>
              <Apple className="w-3.5 h-3.5" />
              <span>Fibre: <strong className="tabular-nums">{s.fibreG}g</strong></span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('sleep')}
          className="text-left rounded-3xl border p-5 md:p-6 backdrop-blur-sm hl-card-sculpt hl-card-hover relative overflow-hidden transition-all"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--hl-surface) 93%, transparent)',
            borderColor: 'var(--hl-border)',
          }}
        >
          <svg aria-hidden="true" viewBox="0 0 220 44" className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-11 opacity-[0.13]">
            <path d="M0 24 Q 70 40, 140 16 T 220 24 L 220 44 L 0 44 Z" fill="var(--hl-primary)" />
          </svg>
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold" style={{ color: 'var(--hl-text-muted)' }}>
                Sleep &amp; Sugar Control
              </span>
              <span
                className="h-8 w-8 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: 'var(--hl-soft)' }}
              >
                <BedDouble className="w-4 h-4" style={{ color: 'var(--hl-accent)' }} />
              </span>
            </div>
            <div className="mt-2 text-2xl font-extrabold tabular-nums">
              {sleepHours}h{' '}
              <span className="text-sm font-medium opacity-70">/ {user.goals.sleepHours}h</span>
            </div>
            <div className="mt-3 h-2 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--hl-ring-track)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, (s.sleepMin / Math.max(1, user.goals.sleepHours * 60)) * 100)}%`,
                  backgroundColor: 'var(--hl-accent)',
                }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs" style={{ color: 'var(--hl-text-muted)' }}>
              <span className="inline-flex items-center gap-1">
                <CandyOff className="w-3.5 h-3.5" />
                Added sugar: <strong className="tabular-nums">{s.addedSugarG}g</strong>
              </span>
              <span className="font-semibold" style={{ color: s.addedSugarG <= user.goals.addedSugarLimitGrams ? '#16a34a' : '#d97706' }}>
                {s.sugarFreeDay ? 'Sugar-Free' : `Limit ${user.goals.addedSugarLimitGrams}g`}
              </span>
            </div>
          </div>
        </button>
      </div>

      {/* Middle 2-Column Analytical Section: Segmented Macro Ring + Clickable 7-Day Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        <Card className="lg:col-span-5 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold">Nutrition &amp; Meal Status</h3>
              <p className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>
                Estimated macro balance for {selectedDate}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('nutrition')}
              className="min-h-[36px] text-xs font-semibold hover:underline whitespace-nowrap"
              style={{ color: 'var(--hl-accent)' }}
            >
              Open Nutrition
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
            <SegmentedMacroRing
              carbsG={s.carbsG}
              proteinG={s.proteinG}
              fatG={s.fatG}
              calories={s.caloriesIn}
              size={124}
              strokeWidth={12}
            />
            <div className="w-full flex-1 space-y-3 text-xs">
              <div>
                <div className="flex justify-between font-semibold mb-1">
                  <span>Carbohydrates</span>
                  <span className="tabular-nums">{s.carbsG}g ({carbsPct}%)</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--hl-ring-track)' }}>
                  <div className="h-full bg-amber-500 rounded-full transition-all duration-500" style={{ width: `${carbsPct}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-semibold mb-1">
                  <span>Protein</span>
                  <span className="tabular-nums">{s.proteinG}g ({proteinPct}%)</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--hl-ring-track)' }}>
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${proteinPct}%`, backgroundColor: 'var(--hl-accent)' }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-semibold mb-1">
                  <span>Fats</span>
                  <span className="tabular-nums">{s.fatG}g ({fatPct}%)</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--hl-ring-track)' }}>
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${fatPct}%`, backgroundColor: 'var(--hl-secondary)' }} />
                </div>
              </div>
            </div>
          </div>

          {/* Breakfast, Lunch, Dinner Status */}
          <div className="grid grid-cols-3 gap-2.5 pt-3 border-t" style={{ borderColor: 'var(--hl-border)' }}>
            {(
              [
                ['Breakfast', s.mealsStatus.breakfast],
                ['Lunch', s.mealsStatus.lunch],
                ['Dinner', s.mealsStatus.dinner],
              ] as const
            ).map(([label, done]) => (
              <button
                key={label}
                type="button"
                onClick={() => onNavigate('nutrition')}
                className="min-h-[58px] rounded-2xl border p-3 text-left transition-transform duration-150 hover:-translate-y-0.5"
                style={{
                  borderColor: done ? 'var(--hl-soft-border)' : 'var(--hl-border)',
                  backgroundColor: done ? 'var(--hl-soft)' : 'var(--hl-canvas)',
                }}
              >
                <div className="text-xs font-semibold truncate">{label}</div>
                <div
                  className="mt-1 text-xs font-semibold"
                  style={{ color: done ? 'var(--hl-accent)' : 'var(--hl-text-muted)' }}
                >
                  {done ? 'Logged' : 'Pending'}
                </div>
              </button>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-7 flex flex-col justify-between space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold">7-Day Fitness Completion &amp; Habits</h3>
              <p className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>
                Tap any day bar to inspect · Habits today: <strong className="tabular-nums">{s.habitsDone} / {s.habitsTotal}</strong> ({habitPct}%)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-semibold hover:underline whitespace-nowrap shrink-0"
              style={{ color: 'var(--hl-accent)' }}
            >
              <Trophy className="w-3.5 h-3.5" />
              Full Reports
            </button>
          </div>

          {/* Interactive Bar Chart */}
          <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-44 pt-2">
            {(weeklyTrend.length > 0 ? weeklyTrend : [s]).map((day) => {
              const weekday = new Intl.DateTimeFormat('en-US', {
                weekday: 'short',
              }).format(new Date(`${day.date}T12:00:00Z`));
              const isSelected = day.date === selectedDate;
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => setSelectedDate(day.date)}
                  title={`${day.date}: ${day.completionPct}% completion`}
                  className="flex flex-col items-center h-full justify-end gap-2 group"
                >
                  <span
                    className="text-[11px] font-semibold tabular-nums transition-opacity"
                    style={{ color: isSelected ? 'var(--hl-accent)' : 'var(--hl-text-muted)' }}
                  >
                    {day.completionPct}%
                  </span>
                  <div
                    className="w-full max-w-[40px] flex-1 rounded-xl flex items-end overflow-hidden p-0.5 transition-transform duration-150 group-hover:scale-[1.04]"
                    style={{ backgroundColor: 'var(--hl-surface-muted)' }}
                  >
                    <div
                      className="w-full rounded-lg transition-all duration-500"
                      style={{
                        height: `${Math.max(8, day.completionPct)}%`,
                        background: isSelected ? 'var(--hl-gradient)' : 'var(--hl-secondary)',
                        opacity: isSelected ? 1 : 0.65,
                      }}
                    />
                  </div>
                  <span className={`text-xs ${isSelected ? 'font-bold underline underline-offset-4' : ''}`}>
                    {weekday}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Daily Habit Progress Strip */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold" style={{ color: 'var(--hl-text-muted)' }}>
                Daily Habit Checklist Progress
              </span>
              <button
                type="button"
                onClick={() => onNavigate('habits')}
                className="font-semibold hover:underline"
                style={{ color: 'var(--hl-accent)' }}
              >
                Update Habits →
              </button>
            </div>
            <div className="h-2.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--hl-ring-track)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${habitPct}%`, background: 'var(--hl-gradient)' }}
              />
            </div>
          </div>
        </Card>
      </div>

      {/* Healthy Indian Meal Spotlight */}
      <Card className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <img
            src={mealThumb}
            alt={currentMealIdea.title}
            referrerPolicy="no-referrer"
            className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl object-cover shrink-0 border"
            style={{ borderColor: 'var(--hl-border)' }}
          />
          <div className="min-w-0">
            <div className="text-xs font-medium" style={{ color: 'var(--hl-text-muted)' }}>
              Indian Meal Idea · {currentMealIdea.meal} · {currentMealIdea.dietType}
            </div>
            <h3 className="mt-0.5 text-base font-bold text-balance">{currentMealIdea.title}</h3>
            <p className="mt-0.5 text-xs sm:text-sm line-clamp-2" style={{ color: 'var(--hl-text-muted)' }}>
              {currentMealIdea.description} ({currentMealIdea.highlights})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 w-full md:w-auto justify-end">
          <button
            type="button"
            onClick={() => setMealIdeaIdx((i) => (i + 1) % HEALTHY_INDIAN_MEAL_IDEAS.length)}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
            style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-surface-muted)' }}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Next Idea
          </button>
          <button
            type="button"
            onClick={() => onNavigate('nutrition')}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
            style={{ background: 'var(--hl-gradient)' }}
          >
            <Utensils className="w-3.5 h-3.5" />
            Log Meal
          </button>
        </div>
      </Card>
    </div>
  );
};
