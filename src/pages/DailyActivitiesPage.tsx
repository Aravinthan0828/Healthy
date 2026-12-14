import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BedDouble,
  CheckSquare,
  Droplets,
  Dumbbell,
  Search,
  Trash2,
  Utensils,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Card, EmptyState, PageBanner, useUIFeedback } from '../components/UI';
import { AppPageId } from '../components/AppShell';

interface UnifiedActivity {
  id: string;
  sheet: 'Water_Tracking' | 'Exercise_Tracking' | 'Food_Tracking' | 'Sleep_Tracking' | 'Daily_Activities';
  module: 'Water' | 'Exercise' | 'Nutrition' | 'Sleep' | 'Habit';
  title: string;
  detail: string;
  time: string;
  date: string;
}

export const DailyActivitiesPage: React.FC<{ onNavigate: (p: AppPageId) => void }> = ({
  onNavigate,
}) => {
  const { selectedDate, refreshDashboard } = useAuth();
  const { notify, confirmAction } = useUIFeedback();
  const [items, setItems] = useState<UnifiedActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filterModule, setFilterModule] = useState<'All' | UnifiedActivity['module']>('All');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [water, exercise, food, sleep, acts] = await Promise.all([
        apiFetch<{ records: any[] }>(`/api/records/Water_Tracking?date=${selectedDate}`),
        apiFetch<{ records: any[] }>(`/api/records/Exercise_Tracking?date=${selectedDate}`),
        apiFetch<{ records: any[] }>(`/api/records/Food_Tracking?date=${selectedDate}`),
        apiFetch<{ records: any[] }>(`/api/records/Sleep_Tracking?date=${selectedDate}`),
        apiFetch<{ records: any[] }>(`/api/records/Daily_Activities?date=${selectedDate}`),
      ]);

      const merged: UnifiedActivity[] = [
        ...water.records.map((r) => ({
          id: r.id,
          sheet: 'Water_Tracking' as const,
          module: 'Water' as const,
          title: `Water Intake · ${r.amount_ml} ml`,
          detail: r.notes || 'Hydration entry',
          time: r.time || '09:00',
          date: r.date,
        })),
        ...exercise.records.map((r) => ({
          id: r.id,
          sheet: 'Exercise_Tracking' as const,
          module: 'Exercise' as const,
          title: `${r.activity_name} (${r.duration_min} min)`,
          detail: `${r.intensity} intensity · ~${r.calories_est} kcal${r.notes ? ` · ${r.notes}` : ''}`,
          time: r.start_time || '07:00',
          date: r.date,
        })),
        ...food.records.map((r) => ({
          id: r.id,
          sheet: 'Food_Tracking' as const,
          module: 'Nutrition' as const,
          title: `${r.meal_type}: ${r.food_name}`,
          detail: `${r.calories} kcal · ${r.protein_g}g protein · ${r.added_sugar_g}g added sugar`,
          time: r.meal_time || '12:30',
          date: r.date,
        })),
        ...sleep.records.map((r) => ({
          id: r.id,
          sheet: 'Sleep_Tracking' as const,
          module: 'Sleep' as const,
          title: `Sleep · ${(Number(r.duration_min) / 60).toFixed(1)} hrs (${r.quality})`,
          detail: `${r.bedtime} → ${r.wakeup_time} · ${r.interruptions} interruptions`,
          time: r.wakeup_time || '06:30',
          date: r.date,
        })),
        ...acts.records
          .filter((r) => r.type === 'habit' && String(r.completed) === 'true')
          .map((r) => ({
            id: r.id,
            sheet: 'Daily_Activities' as const,
            module: 'Habit' as const,
            title: `Habit Completed: ${r.title}`,
            detail: r.notes || 'Daily habit checklist',
            time: r.time || '08:00',
            date: r.date,
          })),
      ].sort((a, b) => a.time.localeCompare(b.time));

      setItems(merged);
    } catch (err: any) {
      notify(err.message || 'Could not load daily activities.', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, notify]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleDelete = async (item: UnifiedActivity) => {
    const ok = await confirmAction({
      title: 'Delete activity record?',
      message: `Remove "${item.title}" from ${item.date}? This updates your Excel database immediately.`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await apiFetch(`/api/records/${item.sheet}/${item.id}`, { method: 'DELETE' });
      await loadAll();
      await refreshDashboard();
      notify('Activity deleted.');
    } catch (err: any) {
      notify(err.message || 'Delete failed.', 'error');
    }
  };

  const filtered = items.filter((item) => {
    if (filterModule !== 'All' && item.module !== filterModule) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getIcon = (m: UnifiedActivity['module']) => {
    if (m === 'Water') return <Droplets className="w-4 h-4" />;
    if (m === 'Exercise') return <Dumbbell className="w-4 h-4" />;
    if (m === 'Nutrition') return <Utensils className="w-4 h-4" />;
    if (m === 'Sleep') return <BedDouble className="w-4 h-4" />;
    return <CheckSquare className="w-4 h-4" />;
  };

  return (
    <div className="space-y-6">
      <PageBanner
        icon={<Activity className="w-6 h-6" />}
        title={`Daily Activity Log · ${selectedDate}`}
        subtitle="Unified chronological timeline of your hydration, workouts, meals, sleep, and completed habits."
        metricLabel="Entries Shown"
        metricValue={`${filtered.length} records`}
      />

      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Daily Activity Log · {selectedDate}</h2>
            <p className="text-sm mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
              Search, filter, and manage every record logged across all trackers.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['All', 'Water', 'Exercise', 'Nutrition', 'Sleep', 'Habit'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterModule(tab)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  filterModule === tab ? 'text-white' : ''
                }`}
                style={{
                  background: filterModule === tab ? 'var(--hl-gradient)' : 'var(--hl-surface-muted)',
                  borderColor: filterModule === tab ? 'transparent' : 'var(--hl-border)',
                }}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search logged water, workouts, meals, sleep, or habits..."
            className="w-full min-h-[42px] rounded-xl border pl-10 pr-4 py-2 text-sm outline-none"
            style={{
              backgroundColor: 'var(--hl-canvas)',
              borderColor: 'var(--hl-border)',
            }}
          />
        </div>
      </Card>

      {loading ? (
        <Card className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-14 rounded-2xl animate-pulse"
              style={{ backgroundColor: 'var(--hl-surface-muted)' }}
            />
          ))}
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Activity className="w-6 h-6" />}
          title="No activities logged for this filter"
          description="Start logging water, workouts, nutritious Indian meals, sleep, or habits to build your daily timeline."
          actionLabel="Go to Dashboard"
          onAction={() => onNavigate('dashboard')}
        />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="divide-y" style={{ borderColor: 'var(--hl-border)' }}>
            {filtered.map((item) => (
              <div
                key={`${item.sheet}_${item.id}`}
                className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:opacity-95"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: 'var(--hl-soft)',
                      color: 'var(--hl-accent)',
                    }}
                  >
                    {getIcon(item.module)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">{item.title}</div>
                    <div className="text-xs truncate mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
                      <span className="font-mono tabular-nums">{item.time}</span> · {item.module} · {item.detail}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  aria-label={`Delete ${item.title}`}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-rose-500 hover:bg-rose-500/10 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
