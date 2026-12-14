import React, { useCallback, useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  FileText,
  Share2,
} from 'lucide-react';
import { DashboardSummary } from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Card, PageBanner, ProgressRing, useUIFeedback } from '../components/UI';

const SHARE_FIELDS = [
  { key: 'completion', label: 'Overall Completion %' },
  { key: 'water', label: 'Water Consumption' },
  { key: 'exercise', label: 'Exercise Duration' },
  { key: 'protein', label: 'Protein Intake' },
  { key: 'produce', label: 'Fruits & Vegetables' },
  { key: 'sugar', label: 'Sugar Consumption' },
  { key: 'meals', label: 'Breakfast, Lunch & Dinner' },
  { key: 'sleep', label: 'Sleep Duration' },
  { key: 'habits', label: 'Daily Habits' },
  { key: 'weight', label: 'Weight (when recorded)' },
] as const;

type ShareKey = (typeof SHARE_FIELDS)[number]['key'];

export const ReportsPage: React.FC = () => {
  const { user, selectedDate } = useAuth();
  const { notify } = useUIFeedback();

  const [range, setRange] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [days, setDays] = useState<DashboardSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFields, setSelectedFields] = useState<Record<ShareKey, boolean>>({
    completion: true,
    water: true,
    exercise: true,
    protein: true,
    produce: true,
    sugar: true,
    meals: true,
    sleep: true,
    habits: true,
    weight: true,
  });

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ days: DashboardSummary[] }>(
        `/api/reports?range=${range}&date=${encodeURIComponent(selectedDate)}`
      );
      setDays(res.days || []);
    } catch (err: any) {
      notify(err.message || 'Could not load reports.', 'error');
    } finally {
      setLoading(false);
    }
  }, [range, selectedDate, notify]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  if (!user) return null;

  const latest = days[days.length - 1];
  const avgCompletion =
    days.length > 0
      ? Math.round(days.reduce((s, d) => s + d.completionPct, 0) / days.length)
      : 0;

  const toggleField = (k: ShareKey) => {
    setSelectedFields((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  const buildReportText = () => {
    if (!latest) return '';
    const lines: string[] = [
      `Healthy Life ${range.toUpperCase()} Report — ${user.full_name}`,
      `Date: ${range === 'daily' ? latest.date : `${days[0]?.date} to ${latest.date}`}`,
      '----------------------------------------',
    ];
    if (selectedFields.completion) {
      lines.push(
        `Overall Completion: ${range === 'daily' ? latest.completionPct : avgCompletion}%`
      );
    }
    if (selectedFields.water) {
      const totalW = days.reduce((s, d) => s + d.waterMl, 0);
      lines.push(
        `Water: ${(totalW / 1000).toFixed(2)} L ${range !== 'daily' ? `(Avg ${(totalW / days.length / 1000).toFixed(2)} L/day)` : ''}`
      );
    }
    if (selectedFields.exercise) {
      const totalEx = days.reduce((s, d) => s + d.exerciseMin, 0);
      lines.push(`Exercise: ${totalEx} min`);
    }
    if (selectedFields.protein) {
      const avgP = days.reduce((s, d) => s + d.proteinG, 0) / Math.max(1, days.length);
      lines.push(`Protein: ${avgP.toFixed(1)} g${range !== 'daily' ? '/day avg' : ''}`);
    }
    if (selectedFields.produce) {
      const f = days.reduce((s, d) => s + d.fruitServings, 0);
      const v = days.reduce((s, d) => s + d.vegServings, 0);
      lines.push(`Fruits & Vegetables: ${f.toFixed(1)} fruit · ${v.toFixed(1)} veg servings`);
    }
    if (selectedFields.sugar) {
      lines.push(`Added Sugar (latest day): ${latest.addedSugarG} g`);
    }
    if (selectedFields.meals) {
      lines.push(
        `Meals Today: Breakfast (${latest.mealsStatus.breakfast ? 'Yes' : 'No'}), Lunch (${latest.mealsStatus.lunch ? 'Yes' : 'No'}), Dinner (${latest.mealsStatus.dinner ? 'Yes' : 'No'})`
      );
    }
    if (selectedFields.sleep) {
      lines.push(`Sleep (latest): ${(latest.sleepMin / 60).toFixed(1)} hrs`);
    }
    if (selectedFields.habits) {
      lines.push(`Daily Habits: ${latest.habitsDone} / ${latest.habitsTotal}`);
    }
    if (selectedFields.weight && user.privacy.shareWeightInReports && latest.latestWeightKg) {
      lines.push(`Weight: ${latest.latestWeightKg} kg`);
    }
    lines.push('----------------------------------------');
    lines.push('Your Health. Your Habits. Your Better Tomorrow.');
    return lines.join('\n');
  };

  const handleExportPdf = () => {
    const text = buildReportText();
    if (!text) return;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('Healthy Life — Personal Wellness Report', 14, 20);
    doc.setFontSize(11);
    const split = doc.splitTextToSize(text, 180);
    doc.text(split, 14, 34);
    doc.save(`healthy_life_${range}_report_${selectedDate}.pdf`);
    notify('PDF report downloaded!');
  };

  const handleDownloadTxt = () => {
    const text = buildReportText();
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `healthy_life_${range}_report_${selectedDate}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Text report downloaded!');
  };

  const handleShareWhatsApp = () => {
    const text = buildReportText();
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  const handleExcelExport = () => {
    window.location.href = '/api/excel/export';
    notify('Downloading full 10-sheet Excel workbook (.xlsx)...');
  };

  return (
    <div className="space-y-6">
      <PageBanner
        icon={<BarChart3 className="w-6 h-6" />}
        title="Wellness Reports & Exports"
        subtitle="Review daily, weekly, and monthly summaries, export PDF or Excel, and share selected metrics."
        metricLabel={`${range === 'daily' ? 'Daily' : range === 'weekly' ? 'Weekly' : 'Monthly'} Score`}
        metricValue={`${range === 'daily' ? latest?.completionPct || 0 : avgCompletion}%`}
      />

      <Card>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Reports & Analytics</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
              Auto-calculated wellness reports synced to Daily_Reports in your Excel workbook.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-xl p-1 self-start" style={{ backgroundColor: 'var(--hl-surface-muted)' }}>
            {(['daily', 'weekly', 'monthly'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                  range === r ? 'text-white shadow-sm' : ''
                }`}
                style={{ background: range === r ? 'var(--hl-gradient)' : 'transparent' }}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold capitalize">{range} Performance Summary</h3>
              <p className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>
                {range === 'daily'
                  ? selectedDate
                  : `${days[0]?.date || selectedDate} → ${latest?.date || selectedDate}`}
              </p>
            </div>
            <ProgressRing
              percent={range === 'daily' ? latest?.completionPct || 0 : avgCompletion}
              size={96}
              strokeWidth={9}
              sublabel="Avg Score"
            />
          </div>

          {loading || !latest ? (
            <div className="h-36 rounded-2xl animate-pulse" style={{ backgroundColor: 'var(--hl-surface-muted)' }} />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border p-3.5" style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-canvas)' }}>
                <div className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>Water Total</div>
                <div className="mt-1 text-lg font-extrabold tabular-nums">
                  {(days.reduce((s, d) => s + d.waterMl, 0) / 1000).toFixed(2)} L
                </div>
              </div>
              <div className="rounded-2xl border p-3.5" style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-canvas)' }}>
                <div className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>Exercise Total</div>
                <div className="mt-1 text-lg font-extrabold tabular-nums">
                  {days.reduce((s, d) => s + d.exerciseMin, 0)} min
                </div>
              </div>
              <div className="rounded-2xl border p-3.5" style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-canvas)' }}>
                <div className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>Avg Protein</div>
                <div className="mt-1 text-lg font-extrabold tabular-nums">
                  {(days.reduce((s, d) => s + d.proteinG, 0) / Math.max(1, days.length)).toFixed(1)} g
                </div>
              </div>
              <div className="rounded-2xl border p-3.5" style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-canvas)' }}>
                <div className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>Fruits & Veg</div>
                <div className="mt-1 text-lg font-extrabold tabular-nums">
                  {days.reduce((s, d) => s + d.fruitServings, 0).toFixed(1)}F ·{' '}
                  {days.reduce((s, d) => s + d.vegServings, 0).toFixed(1)}V
                </div>
              </div>
              <div className="rounded-2xl border p-3.5" style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-canvas)' }}>
                <div className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>Avg Sleep</div>
                <div className="mt-1 text-lg font-extrabold tabular-nums">
                  {(days.reduce((s, d) => s + d.sleepMin, 0) / Math.max(1, days.length) / 60).toFixed(1)} hrs
                </div>
              </div>
              <div className="rounded-2xl border p-3.5" style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-canvas)' }}>
                <div className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>Habits Today</div>
                <div className="mt-1 text-lg font-extrabold tabular-nums">
                  {latest.habitsDone} / {latest.habitsTotal}
                </div>
              </div>
            </div>
          )}

          {/* Action Exports */}
          <div className="pt-4 border-t flex flex-wrap gap-2.5" style={{ borderColor: 'var(--hl-border)' }}>
            <button
              type="button"
              onClick={handleExportPdf}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white"
              style={{ background: 'var(--hl-gradient)' }}
            >
              <FileText className="w-4 h-4" />
              Export PDF
            </button>
            <button
              type="button"
              onClick={handleExcelExport}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold"
              style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-surface-muted)' }}
            >
              <FileSpreadsheet className="w-4 h-4" style={{ color: 'var(--hl-secondary)' }} />
              Download Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold"
              style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-surface-muted)' }}
            >
              <Download className="w-4 h-4" />
              Download Report (.txt)
            </button>
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-semibold"
            >
              <Share2 className="w-4 h-4" />
              Share on WhatsApp
            </button>
          </div>
        </Card>

        {/* Selective Share Builder */}
        <Card className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4" style={{ color: 'var(--hl-accent)' }} />
            <h3 className="text-base font-bold">Customize Shared Information</h3>
          </div>
          <p className="text-xs" style={{ color: 'var(--hl-text-muted)' }}>
            Select which metrics to include in your PDF, downloadable file, and WhatsApp message.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
            {SHARE_FIELDS.map((f) => (
              <label
                key={f.key}
                className="flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold cursor-pointer"
                style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-canvas)' }}
              >
                <span>{f.label}</span>
                <input
                  type="checkbox"
                  checked={selectedFields[f.key]}
                  onChange={() => toggleField(f.key)}
                  className="h-4 w-4 rounded"
                />
              </label>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
