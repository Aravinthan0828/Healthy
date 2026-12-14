import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Ruler, Trash2 } from 'lucide-react';
import { BodyRecord } from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Card, EmptyState, PageBanner, useUIFeedback } from '../components/UI';

export const BodyMeasurementsPage: React.FC = () => {
  const { selectedDate, refreshDashboard } = useAuth();
  const { notify, confirmAction } = useUIFeedback();

  const [records, setRecords] = useState<BodyRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [heightCm, setHeightCm] = useState('170');
  const [weightKg, setWeightKg] = useState('68');
  const [waistCm, setWaistCm] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [hipCm, setHipCm] = useState('');
  const [armCm, setArmCm] = useState('');
  const [notes, setNotes] = useState('');

  const loadBody = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ records: BodyRecord[] }>('/api/records/Body_Tracking');
      const sorted = (res.records || []).sort((a, b) =>
        String(b.date).localeCompare(String(a.date))
      );
      setRecords(sorted);
      if (sorted[0]?.height_cm) {
        setHeightCm(String(sorted[0].height_cm));
      }
    } catch (err: any) {
      notify(err.message || 'Could not load body measurements.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadBody();
  }, [loadBody]);

  const hNum = Number(heightCm) || 170;
  const wNum = Number(weightKg) || 68;
  const liveBmi = Math.round((wNum / ((hNum / 100) * (hNum / 100))) * 10) / 10;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/records/Body_Tracking', {
        method: 'POST',
        body: JSON.stringify({
          date: selectedDate,
          height_cm: hNum,
          weight_kg: wNum,
          waist_cm: Number(waistCm) || 0,
          chest_cm: Number(chestCm) || 0,
          hip_cm: Number(hipCm) || 0,
          arm_cm: Number(armCm) || 0,
          notes,
        }),
      });
      setNotes('');
      await loadBody();
      await refreshDashboard();
      notify('Body measurement saved!');
    } catch (err: any) {
      notify(err.message || 'Could not save measurements.', 'error');
    }
  };

  const handleDelete = async (r: BodyRecord) => {
    const ok = await confirmAction({
      title: 'Delete measurement entry?',
      message: `Remove record from ${r.date} (${r.weight_kg} kg)?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    await apiFetch(`/api/records/Body_Tracking/${r.id}`, { method: 'DELETE' });
    await loadBody();
    await refreshDashboard();
    notify('Measurement removed.');
  };

  const chartPoints = [...records].reverse().slice(-10);
  const weights = chartPoints.map((p) => Number(p.weight_kg || 0));
  const minW = weights.length ? Math.min(...weights) - 2 : 50;
  const maxW = weights.length ? Math.max(...weights) + 2 : 90;

  return (
    <div className="space-y-6">
      <PageBanner
        icon={<Ruler className="w-6 h-6" />}
        title="Body Measurements & Trends"
        subtitle={`Track weight, height, waist, and estimated BMI check-ins for ${selectedDate}.`}
        metricLabel="Current Check-In"
        metricValue={`${wNum} kg · BMI ${liveBmi}`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5">
          <h2 className="text-xl font-bold">Body Measurements & BMI Estimate</h2>
          <p className="text-xs mt-0.5 mb-4" style={{ color: 'var(--hl-text-muted)' }}>
            Track long-term trends neutrally alongside energy, sleep, and strength.
          </p>

          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Height (cm) *</label>
                <input
                  type="number"
                  step="0.5"
                  min="50"
                  max="250"
                  required
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Weight (kg) *</label>
                <input
                  type="number"
                  step="0.1"
                  min="20"
                  max="350"
                  required
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
            </div>

            <div
              className="rounded-2xl border p-3.5 flex items-center justify-between"
              style={{ backgroundColor: 'var(--hl-soft)', borderColor: 'var(--hl-soft-border)' }}
            >
              <div>
                <div className="text-xs font-semibold">Estimated BMI Index</div>
                <div className="text-[11px]" style={{ color: 'var(--hl-text-muted)' }}>
                  General wellness reference only
                </div>
              </div>
              <div className="text-xl font-extrabold tabular-nums" style={{ color: 'var(--hl-primary)' }}>
                {liveBmi}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold mb-1">Waist (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={waistCm}
                  onChange={(e) => setWaistCm(e.target.value)}
                  placeholder="Optional"
                  className="w-full min-h-[38px] rounded-xl border px-2.5 text-xs tabular-nums"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Chest (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={chestCm}
                  onChange={(e) => setChestCm(e.target.value)}
                  placeholder="Optional"
                  className="w-full min-h-[38px] rounded-xl border px-2.5 text-xs tabular-nums"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Hip (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={hipCm}
                  onChange={(e) => setHipCm(e.target.value)}
                  placeholder="Optional"
                  className="w-full min-h-[38px] rounded-xl border px-2.5 text-xs tabular-nums"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Arm (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={armCm}
                  onChange={(e) => setArmCm(e.target.value)}
                  placeholder="Optional"
                  className="w-full min-h-[38px] rounded-xl border px-2.5 text-xs tabular-nums"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Morning check-in"
                className="w-full min-h-[40px] rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
              style={{ background: 'var(--hl-gradient)' }}
            >
              <Plus className="w-4 h-4" />
              Save Measurement
            </button>
          </form>
        </Card>

        <Card className="lg:col-span-7 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-base font-bold">Weight & Waist Trend</h3>
            <p className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>
              Recent recorded weight checkpoints
            </p>
          </div>

          {chartPoints.length === 0 ? (
            <EmptyState
              icon={<Ruler className="w-6 h-6" />}
              title="No measurements recorded yet"
              description="Log your first measurement to visualize progress over time."
            />
          ) : (
            <div className="space-y-3">
              <svg viewBox="0 0 500 180" className="w-full h-44 overflow-visible">
                {chartPoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="var(--hl-accent)"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={chartPoints
                      .map((p, idx) => {
                        const x = (idx / (chartPoints.length - 1)) * 460 + 20;
                        const y =
                          150 -
                          ((Number(p.weight_kg) - minW) / Math.max(1, maxW - minW)) * 120;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                )}
                {chartPoints.map((p, idx) => {
                  const x =
                    chartPoints.length === 1
                      ? 250
                      : (idx / (chartPoints.length - 1)) * 460 + 20;
                  const y =
                    150 -
                    ((Number(p.weight_kg) - minW) / Math.max(1, maxW - minW)) * 120;
                  return (
                    <g key={p.id}>
                      <circle cx={x} cy={y} r="5" fill="var(--hl-primary)" />
                      <text
                        x={x}
                        y={y - 10}
                        textAnchor="middle"
                        fontSize="11"
                        fill="currentColor"
                        className="tabular-nums font-semibold"
                      >
                        {p.weight_kg}kg
                      </text>
                      <text
                        x={x}
                        y={172}
                        textAnchor="middle"
                        fontSize="10"
                        fill="var(--hl-text-muted)"
                      >
                        {p.date.slice(5)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </Card>
      </div>

      <Card>
        <h3 className="text-base font-bold mb-4">Measurement History</h3>
        {loading ? (
          <div className="h-24 rounded-2xl animate-pulse" style={{ backgroundColor: 'var(--hl-surface-muted)' }} />
        ) : records.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--hl-text-muted)' }}>No measurements recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b text-xs" style={{ borderColor: 'var(--hl-border)', color: 'var(--hl-text-muted)' }}>
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Weight</th>
                  <th className="py-2.5 pr-4">Height</th>
                  <th className="py-2.5 pr-4">BMI Est.</th>
                  <th className="py-2.5 pr-4">Waist</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--hl-border)' }}>
                {records.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 pr-4 font-mono text-xs">{r.date}</td>
                    <td className="py-3 pr-4 font-bold tabular-nums">{r.weight_kg} kg</td>
                    <td className="py-3 pr-4 tabular-nums">{r.height_cm} cm</td>
                    <td className="py-3 pr-4 tabular-nums">{r.bmi}</td>
                    <td className="py-3 pr-4 tabular-nums">{r.waist_cm ? `${r.waist_cm} cm` : '—'}</td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(r)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
                        aria-label="Delete measurement"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
