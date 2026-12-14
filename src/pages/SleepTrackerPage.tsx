import React, { useCallback, useEffect, useState } from 'react';
import { BedDouble, Bell, Plus, Trash2 } from 'lucide-react';
import { SleepQuality, SleepRecord, calculateSleepMinutes } from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Card, EmptyState, PageBanner, SleepHorizonArc, useUIFeedback } from '../components/UI';
import { AppPageId } from '../components/AppShell';

export const SleepTrackerPage: React.FC<{ onNavigate: (p: AppPageId) => void }> = ({
  onNavigate,
}) => {
  const { user, selectedDate, refreshDashboard } = useAuth();
  const { notify, confirmAction } = useUIFeedback();

  const [records, setRecords] = useState<SleepRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartTab, setChartTab] = useState<'weekly' | 'monthly'>('weekly');

  const [bedtime, setBedtime] = useState('22:30');
  const [wakeup, setWakeup] = useState('06:30');
  const [quality, setQuality] = useState<SleepQuality>('Good');
  const [interruptions, setInterruptions] = useState('0');
  const [notes, setNotes] = useState('');

  const loadSleep = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ records: SleepRecord[] }>('/api/records/Sleep_Tracking');
      setRecords(
        (res.records || []).sort((a, b) => String(b.date).localeCompare(String(a.date)))
      );
    } catch (err: any) {
      notify(err.message || 'Could not load sleep logs.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadSleep();
  }, [loadSleep]);

  if (!user) return null;

  const autoMin = calculateSleepMinutes(bedtime, wakeup);
  const autoHrs = Math.floor(autoMin / 60);
  const autoRem = autoMin % 60;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/records/Sleep_Tracking', {
        method: 'POST',
        body: JSON.stringify({
          date: selectedDate,
          bedtime,
          wakeup_time: wakeup,
          duration_min: autoMin,
          quality,
          interruptions: Number(interruptions) || 0,
          notes,
        }),
      });
      setNotes('');
      await loadSleep();
      await refreshDashboard();
      notify(`Logged ${autoHrs}h ${autoRem}m of sleep.`);
    } catch (err: any) {
      notify(err.message || 'Could not log sleep.', 'error');
    }
  };

  const handleDelete = async (r: SleepRecord) => {
    const ok = await confirmAction({
      title: 'Delete sleep entry?',
      message: `Remove sleep record on ${r.date} (${r.bedtime} → ${r.wakeup_time})?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    await apiFetch(`/api/records/Sleep_Tracking/${r.id}`, { method: 'DELETE' });
    await loadSleep();
    await refreshDashboard();
    notify('Sleep record deleted.');
  };

  const windowCount = chartTab === 'weekly' ? 7 : 30;
  const chartData = records.slice(0, windowCount).reverse();
  const avgMin =
    chartData.length > 0
      ? Math.round(chartData.reduce((s, r) => s + Number(r.duration_min || 0), 0) / chartData.length)
      : 0;

  return (
    <div className="space-y-6">
      <PageBanner
        icon={<BedDouble className="w-6 h-6" />}
        title="Sleep & Recovery Tracker"
        subtitle="Track bedtime, wake-up hours, sleep quality, and recovery trends against your nightly target."
        metricLabel={`${chartTab === 'weekly' ? '7-Day' : '30-Day'} Average`}
        metricValue={`${(avgMin / 60).toFixed(1)} hrs/night`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-xl font-bold">Log Sleep Session</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
                Overnight sleep duration calculates automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
              style={{ borderColor: 'var(--hl-border)' }}
            >
              <Bell className="w-3.5 h-3.5" style={{ color: 'var(--hl-accent)' }} />
              Bedtime Alert
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Bedtime</label>
                <input
                  type="time"
                  value={bedtime}
                  onChange={(e) => setBedtime(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Wake-up Time</label>
                <input
                  type="time"
                  value={wakeup}
                  onChange={(e) => setWakeup(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
            </div>

            <SleepHorizonArc
              bedtime={bedtime}
              wakeup={wakeup}
              durationMin={autoMin}
              goalHours={user.goals.sleepHours}
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Sleep Quality</label>
                <select
                  value={quality}
                  onChange={(e) => setQuality(e.target.value as SleepQuality)}
                  className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                >
                  <option value="Poor">Poor</option>
                  <option value="Fair">Fair</option>
                  <option value="Good">Good</option>
                  <option value="Excellent">Excellent</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Night Interruptions</label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={interruptions}
                  onChange={(e) => setInterruptions(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Sleep Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="No screens 30 min before bed, felt rested"
                className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
              style={{ background: 'var(--hl-gradient)' }}
            >
              <Plus className="w-4 h-4" />
              Save Sleep Log
            </button>
          </form>
        </Card>

        <Card className="lg:col-span-7 flex flex-col justify-between space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold">Sleep Duration Trend</h3>
              <p className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>
                Average: <strong className="tabular-nums">{(avgMin / 60).toFixed(1)} hrs/night</strong> · Goal {user.goals.sleepHours}h
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-xl p-1" style={{ backgroundColor: 'var(--hl-surface-muted)' }}>
              {(['weekly', 'monthly'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setChartTab(tab)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize ${
                    chartTab === tab ? 'text-white' : ''
                  }`}
                  style={{ background: chartTab === tab ? 'var(--hl-primary)' : 'transparent' }}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {chartData.length === 0 ? (
            <EmptyState
              icon={<BedDouble className="w-6 h-6" />}
              title="No sleep records yet"
              description="Log your bedtime and wake-up time to view your nightly sleep chart."
            />
          ) : (
            <div className="flex items-end gap-2 h-48 pt-4 overflow-x-auto">
              {chartData.map((r) => {
                const hrs = Number(r.duration_min || 0) / 60;
                const pct = Math.min(100, Math.round((hrs / 10) * 100));
                return (
                  <div key={r.id} className="flex-1 min-w-[26px] flex flex-col items-center h-full justify-end gap-1.5">
                    <span className="text-[10px] font-semibold tabular-nums">{hrs.toFixed(1)}h</span>
                    <div className="w-full max-w-[32px] flex-1 rounded-xl flex items-end p-0.5" style={{ backgroundColor: 'var(--hl-surface-muted)' }}>
                      <div
                        className="w-full rounded-lg"
                        style={{
                          height: `${Math.max(10, pct)}%`,
                          background: hrs >= user.goals.sleepHours ? 'var(--hl-gradient)' : 'var(--hl-secondary)',
                        }}
                      />
                    </div>
                    <span className="text-[10px] font-mono">{r.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <Card>
        <h3 className="text-base font-bold mb-4">Sleep History</h3>
        {loading ? (
          <div className="h-24 rounded-2xl animate-pulse" style={{ backgroundColor: 'var(--hl-surface-muted)' }} />
        ) : records.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--hl-text-muted)' }}>No sleep records saved yet.</p>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--hl-border)' }}>
            {records.map((r) => (
              <div key={r.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold tabular-nums">
                    {r.date} · {(Number(r.duration_min) / 60).toFixed(1)} hrs ({r.quality})
                  </div>
                  <div className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>
                    {r.bedtime} → {r.wakeup_time} · {r.interruptions} interruptions
                    {r.notes ? ` · ${r.notes}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(r)}
                  className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"
                  aria-label="Delete sleep log"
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
