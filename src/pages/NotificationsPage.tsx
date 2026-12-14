import React, { useCallback, useEffect, useState } from 'react';
import { Bell, BellRing, Plus, Trash2 } from 'lucide-react';
import { NotificationSetting } from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Card, PageBanner, useUIFeedback } from '../components/UI';

export const NotificationsPage: React.FC = () => {
  const { selectedDate } = useAuth();
  const { notify, confirmAction } = useUIFeedback();

  const [reminders, setReminders] = useState<NotificationSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [permState, setPermState] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('15:00');
  const [newFreq, setNewFreq] = useState<'daily' | 'hourly' | 'weekdays'>('daily');

  const loadReminders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ records: NotificationSetting[] }>(
        '/api/records/Notifications'
      );
      setReminders(res.records || []);
    } catch (err: any) {
      notify(err.message || 'Could not load reminders.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadReminders();
  }, [loadReminders]);

  const requestPermission = async () => {
    if (typeof Notification === 'undefined') {
      notify('Browser notifications are not supported on this device.', 'info');
      return;
    }
    const res = await Notification.requestPermission();
    setPermState(res);
    if (res === 'granted') {
      new Notification('Healthy Life Reminders Active', {
        body: 'You will now receive your scheduled wellness reminders.',
        icon: '/pwa-192x192.png',
      });
      notify('Browser notifications enabled!');
    } else {
      notify('Notification permission not granted.', 'info');
    }
  };

  const sendTestAlert = () => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification('Healthy Life Check-In', {
        body: 'Time for a glass of water and a quick posture stretch!',
        icon: '/pwa-192x192.png',
      });
      notify('Test notification sent.');
    } else {
      notify('Enable browser notifications first to receive system alerts.', 'info');
    }
  };

  const toggleReminder = async (r: NotificationSetting) => {
    const next = String(r.enabled) !== 'true';
    await apiFetch(`/api/records/Notifications/${r.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled: next }),
    });
    await loadReminders();
    notify(`${r.title} ${next ? 'enabled' : 'paused'}.`);
  };

  const updateTime = async (r: NotificationSetting, time: string) => {
    await apiFetch(`/api/records/Notifications/${r.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ time }),
    });
    await loadReminders();
    notify('Reminder time updated.');
  };

  const addCustomReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await apiFetch('/api/records/Notifications', {
      method: 'POST',
      body: JSON.stringify({
        date: selectedDate,
        title: newTitle.trim(),
        time: newTime,
        frequency: newFreq,
        enabled: true,
        channel: 'browser',
      }),
    });
    setNewTitle('');
    await loadReminders();
    notify('Custom reminder added!');
  };

  const deleteReminder = async (r: NotificationSetting) => {
    const ok = await confirmAction({
      title: 'Delete reminder?',
      message: `Remove "${r.title}"?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    await apiFetch(`/api/records/Notifications/${r.id}`, { method: 'DELETE' });
    await loadReminders();
    notify('Reminder deleted.');
  };

  return (
    <div className="space-y-6">
      <PageBanner
        icon={<Bell className="w-6 h-6" />}
        title="Wellness Reminders & Alerts"
        subtitle="Schedule hydration pings, movement prompts, meal reminders, and bedtime alerts."
        metricLabel="Active Reminders"
        metricValue={`${reminders.filter((r) => String(r.enabled) === 'true').length} / ${reminders.length}`}
      />

      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Configurable Wellness Reminders</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
              Browser permission status: <strong className="capitalize">{permState}</strong>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {permState !== 'granted' && (
              <button
                type="button"
                onClick={requestPermission}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ background: 'var(--hl-gradient)' }}
              >
                <BellRing className="w-4 h-4" />
                Enable Browser Alerts
              </button>
            )}
            <button
              type="button"
              onClick={sendTestAlert}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold"
              style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-surface-muted)' }}
            >
              <Bell className="w-4 h-4" />
              Test Notification
            </button>
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="text-base font-bold mb-3">Create Custom Reminder</h3>
        <form onSubmit={addCustomReminder} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g., Evening herbal tea / Stretch break"
            className="sm:col-span-2 min-h-[42px] rounded-xl border px-3 py-2 text-sm"
            style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
          />
          <select
            value={newFreq}
            onChange={(e) => setNewFreq(e.target.value as any)}
            className="min-h-[42px] rounded-xl border px-3 py-2 text-sm"
            style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
          >
            <option value="daily">Daily</option>
            <option value="hourly">Hourly (7 AM – 10 PM)</option>
            <option value="weekdays">Weekdays</option>
          </select>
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
              className="min-h-[42px] rounded-xl px-4 text-xs font-semibold text-white inline-flex items-center gap-1"
              style={{ background: 'var(--hl-gradient)' }}
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>
        </form>
      </Card>

      <Card>
        <h3 className="text-base font-bold mb-4">All Scheduled Reminders</h3>
        {loading ? (
          <div className="h-32 rounded-2xl animate-pulse" style={{ backgroundColor: 'var(--hl-surface-muted)' }} />
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--hl-border)' }}>
            {reminders.map((r) => {
              const isOn = String(r.enabled) === 'true';
              return (
                <div key={r.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold">{r.title}</div>
                    <div className="text-xs capitalize" style={{ color: 'var(--hl-text-muted)' }}>
                      Frequency: {r.frequency}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="time"
                      value={r.time}
                      onChange={(e) => updateTime(r, e.target.value)}
                      className="min-h-[36px] rounded-xl border px-2.5 text-xs tabular-nums"
                      style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                    />
                    <button
                      type="button"
                      onClick={() => toggleReminder(r)}
                      className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold border transition-colors ${
                        isOn ? 'text-white' : ''
                      }`}
                      style={{
                        background: isOn ? 'var(--hl-gradient)' : 'var(--hl-surface-muted)',
                        borderColor: isOn ? 'transparent' : 'var(--hl-border)',
                      }}
                    >
                      {isOn ? 'Enabled' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteReminder(r)}
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"
                      aria-label="Delete reminder"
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
