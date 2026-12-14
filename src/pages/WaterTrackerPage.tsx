import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Droplets, Plus, Trash2 } from 'lucide-react';
import { WaterRecord } from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Card, EmptyState, PageBanner, WaterWaveVessel, useUIFeedback } from '../components/UI';
import { AppPageId } from '../components/AppShell';

export const WaterTrackerPage: React.FC<{ onNavigate: (p: AppPageId) => void }> = ({
  onNavigate,
}) => {
  const { user, selectedDate, updateProfile, refreshDashboard } = useAuth();
  const { notify, confirmAction } = useUIFeedback();

  const [records, setRecords] = useState<WaterRecord[]>([]);
  const [allRecords, setAllRecords] = useState<WaterRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [customMl, setCustomMl] = useState('300');
  const [time, setTime] = useState(() =>
    new Intl.DateTimeFormat('en-GB', {
      timeZone: user?.timezone || 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date())
  );
  const [notes, setNotes] = useState('');
  const [goalLitres, setGoalLitres] = useState(String(user?.goals.waterLitres || 3));

  const loadWater = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ records: WaterRecord[] }>('/api/records/Water_Tracking');
      setAllRecords(res.records || []);
      setRecords((res.records || []).filter((r) => r.date === selectedDate));
    } catch (err: any) {
      notify(err.message || 'Could not load water records.', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, notify]);

  useEffect(() => {
    loadWater();
  }, [loadWater]);

  useEffect(() => {
    if (user) setGoalLitres(String(user.goals.waterLitres));
  }, [user]);

  if (!user) return null;

  const totalMl = records.reduce((s, r) => s + Number(r.amount_ml || 0), 0);
  const goalMl = Math.round((user.goals.waterLitres || 3) * 1000);
  const remainingMl = Math.max(0, goalMl - totalMl);
  const pct = Math.min(100, Math.round((totalMl / Math.max(1, goalMl)) * 100));

  const addWater = async (ml: number, customNotes?: string) => {
    if (!ml || ml <= 0) {
      notify('Enter a positive water amount in ml.', 'error');
      return;
    }
    try {
      await apiFetch('/api/records/Water_Tracking', {
        method: 'POST',
        body: JSON.stringify({
          date: selectedDate,
          amount_ml: ml,
          time,
          goal_litres: user.goals.waterLitres,
          notes: customNotes ?? notes,
        }),
      });
      setNotes('');
      await loadWater();
      await refreshDashboard();
      notify(`Logged ${ml} ml of water.`);
    } catch (err: any) {
      notify(err.message || 'Failed to save water entry.', 'error');
    }
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(goalLitres);
    if (!Number.isFinite(val) || val < 0.5 || val > 10) {
      notify('Water goal should be between 0.5 and 10 litres.', 'error');
      return;
    }
    try {
      await updateProfile({
        goals: { ...user.goals, waterLitres: val },
      });
      await refreshDashboard();
      notify(`Daily water goal updated to ${val} L.`);
    } catch (err: any) {
      notify(err.message || 'Could not update goal.', 'error');
    }
  };

  const handleDelete = async (rec: WaterRecord) => {
    const ok = await confirmAction({
      title: 'Delete water entry?',
      message: `Remove ${rec.amount_ml} ml logged at ${rec.time}?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    await apiFetch(`/api/records/Water_Tracking/${rec.id}`, { method: 'DELETE' });
    await loadWater();
    await refreshDashboard();
    notify('Water entry removed.');
  };

  // Hourly breakdown (06:00 - 22:00)
  const hourlyBuckets = new Array(17).fill(0);
  for (const r of records) {
    const hr = Number(String(r.time || '08:00').split(':')[0]);
    if (hr >= 6 && hr <= 22) {
      hourlyBuckets[hr - 6] += Number(r.amount_ml || 0);
    }
  }
  const maxHourly = Math.max(500, ...hourlyBuckets);

  // Daily history (last 7 days)
  const dailyMap = new Map<string, number>();
  for (const r of allRecords) {
    dailyMap.set(r.date, (dailyMap.get(r.date) || 0) + Number(r.amount_ml || 0));
  }
  const recentDays = Array.from(dailyMap.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 7);

  return (
    <div className="space-y-6">
      <PageBanner
        icon={<Droplets className="w-6 h-6" />}
        title="Water & Hydration Tracker"
        subtitle={`Track glasses, bottles, and hourly hydration rhythm for ${selectedDate}.`}
        metricLabel="Today Hydration"
        metricValue={`${(totalMl / 1000).toFixed(2)} / ${user.goals.waterLitres} L`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">Hydration Progress</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
                {selectedDate} · Target {user.goals.waterLitres} L
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
              style={{ borderColor: 'var(--hl-border)' }}
            >
              <Bell className="w-3.5 h-3.5" style={{ color: 'var(--hl-accent)' }} />
              Reminders
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <WaterWaveVessel
              percent={pct}
              litresLabel={`${(totalMl / 1000).toFixed(2)} L`}
              size={148}
            />
            <div className="w-full flex-1 grid grid-cols-2 sm:grid-cols-1 gap-3 text-sm">
              <div
                className="rounded-2xl border p-3.5"
                style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-canvas)' }}
              >
                <div className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>Total Consumed</div>
                <div className="mt-0.5 text-lg font-extrabold tabular-nums">{totalMl} ml</div>
              </div>
              <div
                className="rounded-2xl border p-3.5"
                style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-canvas)' }}
              >
                <div className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>Remaining Target</div>
                <div className="mt-0.5 text-lg font-bold tabular-nums" style={{ color: 'var(--hl-secondary)' }}>
                  {remainingMl} ml
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveGoal} className="pt-4 border-t flex items-end gap-3" style={{ borderColor: 'var(--hl-border)' }}>
            <div className="flex-1">
              <label className="block text-xs font-semibold mb-1">Daily Water Goal (Litres)</label>
              <input
                type="number"
                step="0.25"
                min="0.5"
                max="10"
                value={goalLitres}
                onChange={(e) => setGoalLitres(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border px-3 py-1.5 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>
            <button
              type="submit"
              className="min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--hl-primary)' }}
            >
              Update Target
            </button>
          </form>
        </Card>

        <Card className="lg:col-span-7 space-y-5">
          <div>
            <h3 className="text-base font-bold">Quick Add & Custom Hydration</h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
              Tap a preset glass size or record a custom amount with time.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[100, 250, 500].map((ml) => (
              <button
                key={ml}
                type="button"
                onClick={() => addWater(ml, `Quick +${ml} ml`)}
                className="min-h-[56px] rounded-2xl border p-3 flex flex-col items-center justify-center gap-1 font-bold transition-transform active:scale-[0.98]"
                style={{
                  borderColor: 'var(--hl-soft-border)',
                  backgroundColor: 'var(--hl-soft)',
                  color: 'var(--hl-primary)',
                }}
              >
                <span className="inline-flex items-center gap-1 text-sm tabular-nums">
                  <Plus className="w-3.5 h-3.5" />
                  {ml} ml
                </span>
                <span className="text-[11px] font-medium opacity-75">
                  {ml === 100 ? 'Small sip' : ml === 250 ? 'Standard glass' : 'Bottle'}
                </span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Custom Amount (ml)</label>
              <input
                type="number"
                min="10"
                max="3000"
                value={customMl}
                onChange={(e) => setCustomMl(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Consumption Time</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Note (optional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Morning warm water"
                className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => addWater(Number(customMl))}
            className="min-h-[44px] rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
            style={{ background: 'var(--hl-gradient)' }}
          >
            Log Custom Water ({customMl} ml)
          </button>

          {/* Hourly Chart */}
          <div className="pt-4 border-t" style={{ borderColor: 'var(--hl-border)' }}>
            <div className="text-xs font-semibold mb-3" style={{ color: 'var(--hl-text-muted)' }}>
              Hourly Hydration Breakdown (06:00 – 22:00)
            </div>
            <div className="overflow-x-auto hl-scroll-hide pb-1">
              <div className="grid grid-cols-[repeat(17,minmax(0,1fr))] gap-1.5 items-end h-24 min-w-[440px]">
                {hourlyBuckets.map((val, idx) => (
                  <div key={idx} className="flex flex-col items-center h-full justify-end gap-1">
                    <div
                      className="w-full rounded-t-lg transition-all duration-300"
                      title={`${idx + 6}:00 — ${val} ml`}
                      style={{
                        height: `${val > 0 ? Math.max(14, Math.round((val / maxHourly) * 100)) : 5}%`,
                        background: val > 0 ? 'var(--hl-gradient)' : 'var(--hl-ring-track)',
                      }}
                    />
                    <span className="text-[9px] tabular-nums opacity-65">
                      {idx % 2 === 0 ? `${idx + 6}` : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Records & History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <h3 className="text-base font-bold mb-4">Today&apos;s Water Entries</h3>
          {loading ? (
            <div className="h-24 rounded-2xl animate-pulse" style={{ backgroundColor: 'var(--hl-surface-muted)' }} />
          ) : records.length === 0 ? (
            <EmptyState
              icon={<Droplets className="w-6 h-6" />}
              title="No water logged today"
              description="Tap +250 ml above to log your first glass of water for today."
              actionLabel="Log 250 ml"
              onAction={() => addWater(250, 'First glass')}
            />
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--hl-border)' }}>
              {records.map((r) => (
                <div key={r.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-bold tabular-nums">{r.amount_ml} ml</div>
                    <div className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>
                      <span className="font-mono">{r.time}</span> {r.notes ? `· ${r.notes}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(r)}
                    className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"
                    aria-label="Delete water entry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5">
          <h3 className="text-base font-bold mb-4">Recent Daily Totals</h3>
          {recentDays.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--hl-text-muted)' }}>
              Your multi-day hydration history will appear here once entries are recorded.
            </p>
          ) : (
            <div className="space-y-3">
              {recentDays.map(([d, ml]) => (
                <div key={d} className="flex items-center justify-between text-sm">
                  <span className="font-mono text-xs">{d}</span>
                  <span className="font-bold tabular-nums">{(ml / 1000).toFixed(2)} L ({ml} ml)</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
