import React, { useCallback, useEffect, useState } from 'react';
import { Dumbbell, Plus, Trash2 } from 'lucide-react';
import { ExerciseIntensity, ExerciseRecord } from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Card, EmptyState, PageBanner, useUIFeedback } from '../components/UI';

const EXERCISE_PRESETS = [
  'Walking',
  'Running',
  'Cycling',
  'Yoga',
  'Stretching',
  'Gym',
  'Strength training',
  'Home workouts',
  'Meditation',
  'Custom exercise',
];

function computeDurationMinutes(start: string, end: string): number {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 30;
  let diff = eh * 60 + em - (sh * 60 + sm);
  if (diff <= 0) diff += 24 * 60;
  return Math.min(600, Math.max(1, diff));
}

function estimateCalories(category: string, durationMin: number, intensity: ExerciseIntensity): number {
  const basePerMin: Record<string, number> = {
    Walking: 4,
    Running: 9.5,
    Cycling: 7.5,
    Yoga: 3.5,
    Stretching: 2.5,
    Gym: 6.5,
    'Strength training': 6,
    'Home workouts': 5.5,
    Meditation: 1.3,
    'Custom exercise': 5,
  };
  const mult = intensity === 'Vigorous' ? 1.3 : intensity === 'Low' ? 0.75 : 1;
  return Math.round((basePerMin[category] || 5) * durationMin * mult);
}

export const ExerciseTrackerPage: React.FC = () => {
  const { user, selectedDate, refreshDashboard } = useAuth();
  const { notify, confirmAction } = useUIFeedback();

  const [records, setRecords] = useState<ExerciseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [summaryTab, setSummaryTab] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const [category, setCategory] = useState('Walking');
  const [customName, setCustomName] = useState('');
  const [startTime, setStartTime] = useState('06:30');
  const [endTime, setEndTime] = useState('07:15');
  const [durationOverride, setDurationOverride] = useState('');
  const [intensity, setIntensity] = useState<ExerciseIntensity>('Moderate');
  const [caloriesInput, setCaloriesInput] = useState('');
  const [notes, setNotes] = useState('');

  const loadExercises = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ records: ExerciseRecord[] }>('/api/records/Exercise_Tracking');
      setRecords(res.records || []);
    } catch (err: any) {
      notify(err.message || 'Could not load workouts.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadExercises();
  }, [loadExercises]);

  if (!user) return null;

  const autoDuration = computeDurationMinutes(startTime, endTime);
  const effectiveDuration = durationOverride ? Number(durationOverride) : autoDuration;
  const estCal = caloriesInput
    ? Number(caloriesInput)
    : estimateCalories(category, effectiveDuration, intensity);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const activity_name =
      category === 'Custom exercise'
        ? customName.trim() || 'Custom Workout'
        : category;

    try {
      await apiFetch('/api/records/Exercise_Tracking', {
        method: 'POST',
        body: JSON.stringify({
          date: selectedDate,
          activity_name,
          category,
          start_time: startTime,
          end_time: endTime,
          duration_min: effectiveDuration,
          intensity,
          calories_est: estCal,
          notes,
        }),
      });
      setCustomName('');
      setDurationOverride('');
      setCaloriesInput('');
      setNotes('');
      await loadExercises();
      await refreshDashboard();
      notify(`${activity_name} (${effectiveDuration} min) saved!`);
    } catch (err: any) {
      notify(err.message || 'Could not save workout.', 'error');
    }
  };

  const handleDelete = async (rec: ExerciseRecord) => {
    const ok = await confirmAction({
      title: 'Delete exercise record?',
      message: `Remove "${rec.activity_name}" (${rec.duration_min} min) on ${rec.date}?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    await apiFetch(`/api/records/Exercise_Tracking/${rec.id}`, { method: 'DELETE' });
    await loadExercises();
    await refreshDashboard();
    notify('Exercise removed.');
  };

  // Summary calculations
  const anchor = new Date(`${selectedDate}T12:00:00Z`);
  const windowDays = summaryTab === 'daily' ? 1 : summaryTab === 'weekly' ? 7 : 30;
  const minDate = new Date(anchor);
  minDate.setUTCDate(minDate.getUTCDate() - (windowDays - 1));
  const minIso = minDate.toISOString().slice(0, 10);

  const scopedRecords = records.filter((r) => r.date >= minIso && r.date <= selectedDate);
  const totalMin = scopedRecords.reduce((s, r) => s + Number(r.duration_min || 0), 0);
  const totalCal = scopedRecords.reduce((s, r) => s + Number(r.calories_est || 0), 0);

  return (
    <div className="space-y-6">
      <PageBanner
        icon={<Dumbbell className="w-6 h-6" />}
        title="Exercise & Movement Tracker"
        subtitle={`Log workouts, yoga, walking, or strength training with estimated calorie burn for ${selectedDate}.`}
        metricLabel={`${summaryTab === 'daily' ? 'Today' : summaryTab === 'weekly' ? '7-Day' : '30-Day'} Total`}
        metricValue={`${totalMin} min · ${totalCal} kcal`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form */}
        <Card className="lg:col-span-7">
          <h2 className="text-xl font-bold">Log Exercise & Movement</h2>
          <p className="text-xs mt-0.5 mb-4" style={{ color: 'var(--hl-text-muted)' }}>
            Choose a preset activity or log a custom workout for {selectedDate}.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {EXERCISE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCategory(preset)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                    category === preset ? 'text-white' : ''
                  }`}
                  style={{
                    background: category === preset ? 'var(--hl-gradient)' : 'var(--hl-surface-muted)',
                    borderColor: category === preset ? 'transparent' : 'var(--hl-border)',
                  }}
                >
                  {preset}
                </button>
              ))}
            </div>

            {category === 'Custom exercise' && (
              <div>
                <label className="block text-xs font-semibold mb-1">Custom Activity Name *</label>
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Badminton / Swimming / Surya Namaskar"
                  className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Start Time</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">End Time</label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Duration (min)</label>
                <input
                  type="number"
                  min="1"
                  max="600"
                  placeholder={String(autoDuration)}
                  value={durationOverride}
                  onChange={(e) => setDurationOverride(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Est. Calories</label>
                <input
                  type="number"
                  min="0"
                  max="4000"
                  placeholder={String(estCal)}
                  value={caloriesInput}
                  onChange={(e) => setCaloriesInput(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Intensity</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Low', 'Moderate', 'Vigorous'] as ExerciseIntensity[]).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setIntensity(level)}
                      className={`min-h-[40px] rounded-xl border text-xs font-semibold ${
                        intensity === level ? 'text-white' : ''
                      }`}
                      style={{
                        background: intensity === level ? 'var(--hl-primary)' : 'var(--hl-canvas)',
                        borderColor: intensity === level ? 'transparent' : 'var(--hl-border)',
                      }}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Optional Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Felt energized, 4 km brisk pace"
                  className="w-full min-h-[40px] rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
            </div>

            <button
              type="submit"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
              style={{ background: 'var(--hl-gradient)' }}
            >
              <Plus className="w-4 h-4" />
              Save Exercise ({effectiveDuration} min · ~{estCal} kcal)
            </button>
          </form>
        </Card>

        {/* Daily / Weekly / Monthly Summary */}
        <Card className="lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold">Exercise Summary</h3>
            <div className="flex items-center gap-1 rounded-xl p-1" style={{ backgroundColor: 'var(--hl-surface-muted)' }}>
              {(['daily', 'weekly', 'monthly'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSummaryTab(tab)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize ${
                    summaryTab === tab ? 'text-white shadow-sm' : ''
                  }`}
                  style={{
                    background: summaryTab === tab ? 'var(--hl-primary)' : 'transparent',
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border p-4 relative overflow-hidden" style={{ borderColor: 'var(--hl-soft-border)', backgroundColor: 'var(--hl-soft)' }}>
              <div className="text-xs font-medium" style={{ color: 'var(--hl-text-muted)' }}>Total Duration</div>
              <div className="mt-1 font-display text-2xl font-extrabold tabular-nums" style={{ color: 'var(--hl-accent)' }}>
                {totalMin} min
              </div>
            </div>
            <div className="rounded-2xl border p-4" style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-canvas)' }}>
              <div className="text-xs font-medium" style={{ color: 'var(--hl-text-muted)' }}>Est. Burned</div>
              <div className="mt-1 font-display text-2xl font-extrabold tabular-nums" style={{ color: 'var(--hl-secondary)' }}>
                {totalCal} kcal
              </div>
            </div>
            <div className="rounded-2xl border p-4 col-span-2 space-y-2.5" style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-canvas)' }}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>Sessions Logged</div>
                  <div className="text-lg font-bold tabular-nums">{scopedRecords.length} workouts</div>
                </div>
                <div className="text-right">
                  <div className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>Daily Target</div>
                  <div className="text-sm font-bold tabular-nums">{user.goals.exerciseMinutes} min/day</div>
                </div>
              </div>
              <div className="h-2 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--hl-ring-track)' }}>
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, Math.round((totalMin / Math.max(1, user.goals.exerciseMinutes * windowDays)) * 100))}%`,
                    background: 'var(--hl-gradient)',
                  }}
                />
              </div>
            </div>
          </div>

          <p className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>
            Calorie burn numbers are activity-based estimates for personal trend tracking.
          </p>
        </Card>
      </div>

      {/* History List */}
      <Card>
        <h3 className="text-base font-bold mb-4">
          {summaryTab === 'daily'
            ? `Workouts on ${selectedDate}`
            : summaryTab === 'weekly'
            ? 'Past 7 Days Workouts'
            : 'Past 30 Days Workouts'}
        </h3>
        {loading ? (
          <div className="h-24 rounded-2xl animate-pulse" style={{ backgroundColor: 'var(--hl-surface-muted)' }} />
        ) : scopedRecords.length === 0 ? (
          <EmptyState
            icon={<Dumbbell className="w-6 h-6" />}
            title="No workouts recorded in this range"
            description="Select an activity preset above and log your morning walk, yoga, or gym session."
          />
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--hl-border)' }}>
            {scopedRecords.map((r) => (
              <div key={r.id} className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold">
                    {r.activity_name} · <span className="tabular-nums">{r.duration_min} min</span>
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
                    <span className="font-mono">{r.date}</span> · {r.start_time}–{r.end_time} · {r.intensity} · ~{r.calories_est} kcal
                    {r.notes ? ` · ${r.notes}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(r)}
                  className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"
                  aria-label="Delete exercise"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
