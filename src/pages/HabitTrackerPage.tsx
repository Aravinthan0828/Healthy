import React, { useCallback, useEffect, useState } from 'react';
import { Check, CheckSquare, Edit3, Plus, Trash2 } from 'lucide-react';
import { CustomHabit, DailyActivityRecord } from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Card, EmptyState, PageBanner, ProgressRing, useUIFeedback } from '../components/UI';

export const HabitTrackerPage: React.FC = () => {
  const { user, selectedDate, refreshDashboard } = useAuth();
  const { notify, confirmAction } = useUIFeedback();

  const [habits, setHabits] = useState<CustomHabit[]>([]);
  const [completions, setCompletions] = useState<DailyActivityRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Wellness');
  const [newTime, setNewTime] = useState('08:00');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const loadHabits = useCallback(async () => {
    setLoading(true);
    try {
      const [hRes, aRes] = await Promise.all([
        apiFetch<{ records: CustomHabit[] }>('/api/records/Custom_Habits'),
        apiFetch<{ records: DailyActivityRecord[] }>(
          `/api/records/Daily_Activities?date=${selectedDate}`
        ),
      ]);
      setHabits((hRes.records || []).filter((h) => String(h.active) !== 'false'));
      setCompletions((aRes.records || []).filter((a) => a.type === 'habit'));
    } catch (err: any) {
      notify(err.message || 'Could not load habits.', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, notify]);

  useEffect(() => {
    loadHabits();
  }, [loadHabits]);

  if (!user) return null;

  const getCompletion = (habitId: string) =>
    completions.find((c) => String(c.ref_id) === String(habitId));

  const doneCount = habits.filter((h) => {
    const c = getCompletion(h.id);
    return c && (String(c.completed) === 'true' || c.completed === true);
  }).length;
  const pct = habits.length > 0 ? Math.round((doneCount / habits.length) * 100) : 0;

  const toggleHabit = async (habit: CustomHabit) => {
    const existing = getCompletion(habit.id);
    const nowTime = new Intl.DateTimeFormat('en-GB', {
      timeZone: user.timezone || 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());

    try {
      if (existing) {
        const nextVal = !(String(existing.completed) === 'true' || existing.completed === true);
        await apiFetch(`/api/records/Daily_Activities/${existing.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            completed: nextVal,
            time: nowTime,
            notes: noteDrafts[habit.id] ?? existing.notes ?? '',
          }),
        });
      } else {
        await apiFetch('/api/records/Daily_Activities', {
          method: 'POST',
          body: JSON.stringify({
            date: selectedDate,
            type: 'habit',
            ref_id: habit.id,
            title: habit.title,
            completed: true,
            time: nowTime,
            value: 1,
            unit: 'check',
            notes: noteDrafts[habit.id] || '',
          }),
        });
      }
      await loadHabits();
      await refreshDashboard();
    } catch (err: any) {
      notify(err.message || 'Could not toggle habit.', 'error');
    }
  };

  const handleCreateHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      await apiFetch('/api/records/Custom_Habits', {
        method: 'POST',
        body: JSON.stringify({
          date: selectedDate,
          title: newTitle.trim(),
          category: newCategory,
          target_time: newTime,
        }),
      });
      setNewTitle('');
      await loadHabits();
      await refreshDashboard();
      notify('Custom habit added!');
    } catch (err: any) {
      notify(err.message || 'Could not add habit.', 'error');
    }
  };

  const handleSaveEdit = async (habit: CustomHabit) => {
    if (!editTitle.trim()) return;
    await apiFetch(`/api/records/Custom_Habits/${habit.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: editTitle.trim() }),
    });
    setEditingId(null);
    await loadHabits();
    notify('Habit updated.');
  };

  const handleDeleteHabit = async (habit: CustomHabit) => {
    const ok = await confirmAction({
      title: 'Delete habit?',
      message: `Remove "${habit.title}" from your habit checklist?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    await apiFetch(`/api/records/Custom_Habits/${habit.id}`, { method: 'DELETE' });
    await loadHabits();
    await refreshDashboard();
    notify('Habit deleted.');
  };

  return (
    <div className="space-y-6">
      <PageBanner
        icon={<CheckSquare className="w-6 h-6" />}
        title="Daily Habit Checklist"
        subtitle={`Build daily momentum across wellness rituals and custom habits for ${selectedDate}.`}
        metricLabel="Completed Today"
        metricValue={`${doneCount} / ${habits.length} (${pct}%)`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 flex items-center gap-6">
          <ProgressRing
            percent={pct}
            size={116}
            strokeWidth={10}
            label={`${doneCount}/${habits.length}`}
            sublabel="Habits Done"
          />
          <div>
            <h2 className="text-xl font-bold">Daily Habit Checklist</h2>
            <p className="text-xs mt-1" style={{ color: 'var(--hl-text-muted)' }}>
              {selectedDate} · Predefined daily wellness rituals plus your custom habits.
            </p>
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <h3 className="text-base font-bold mb-3">Create Custom Habit</h3>
          <form onSubmit={handleCreateHabit} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., 10,000 steps / Gratitude journal"
              className="sm:col-span-2 min-h-[42px] rounded-xl border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
            />
            <input
              type="text"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="Category"
              className="min-h-[42px] rounded-xl border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
            />
            <div className="flex gap-2">
              <input
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="flex-1 min-h-[42px] rounded-xl border px-2 py-2 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
              <button
                type="submit"
                className="min-h-[42px] rounded-xl px-4 text-xs font-semibold text-white shrink-0 inline-flex items-center gap-1"
                style={{ background: 'var(--hl-gradient)' }}
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>
          </form>
        </Card>
      </div>

      <Card>
        {loading ? (
          <div className="h-32 rounded-2xl animate-pulse" style={{ backgroundColor: 'var(--hl-surface-muted)' }} />
        ) : habits.length === 0 ? (
          <EmptyState
            icon={<CheckSquare className="w-6 h-6" />}
            title="No habits configured"
            description="Add a habit above to start building your daily streak."
          />
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--hl-border)' }}>
            {habits.map((h) => {
              const comp = getCompletion(h.id);
              const done = Boolean(
                comp && (String(comp.completed) === 'true' || comp.completed === true)
              );
              const isEditing = editingId === h.id;

              return (
                <div key={h.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleHabit(h)}
                      aria-label={`Toggle ${h.title}`}
                      className={`h-7 w-7 rounded-xl border flex items-center justify-center shrink-0 transition-all ${
                        done ? 'text-white border-transparent' : ''
                      }`}
                      style={{
                        background: done ? 'var(--hl-gradient)' : 'var(--hl-canvas)',
                        borderColor: done ? 'transparent' : 'var(--hl-border)',
                      }}
                    >
                      {done && <Check className="w-4 h-4" />}
                    </button>

                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="min-h-[36px] flex-1 rounded-lg border px-2.5 text-sm"
                            style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(h)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
                            style={{ backgroundColor: 'var(--hl-primary)' }}
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <div className={`text-sm font-bold ${done ? 'line-through opacity-65' : ''}`}>
                          {h.title}
                        </div>
                      )}
                      <div className="text-xs mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
                        {h.category} · Target {h.target_time}
                        {done && comp?.time ? ` · Completed at ${comp.time}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pl-10 sm:pl-0">
                    <input
                      type="text"
                      value={noteDrafts[h.id] ?? comp?.notes ?? ''}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [h.id]: e.target.value }))
                      }
                      placeholder="Optional note..."
                      className="min-h-[36px] w-40 rounded-xl border px-2.5 text-xs"
                      style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(isEditing ? null : h.id);
                        setEditTitle(h.title);
                      }}
                      className="p-2 rounded-xl opacity-70 hover:opacity-100"
                      aria-label="Edit habit"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteHabit(h)}
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"
                      aria-label="Delete habit"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};
