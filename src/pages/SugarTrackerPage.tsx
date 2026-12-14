import React, { useCallback, useEffect, useState } from 'react';
import { CandyOff, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { FoodRecord, SugarSource } from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Card, EmptyState, PageBanner, ProgressRing, useUIFeedback } from '../components/UI';

export const SugarTrackerPage: React.FC = () => {
  const { user, selectedDate, updateProfile, refreshDashboard } = useAuth();
  const { notify, confirmAction } = useUIFeedback();

  const [foodRows, setFoodRows] = useState<FoodRecord[]>([]);
  const [sugarFreeFlag, setSugarFreeFlag] = useState(false);
  const [sugarFreeId, setSugarFreeId] = useState<string | null>(null);

  const [itemName, setItemName] = useState('');
  const [source, setSource] = useState<SugarSource>('added_sugar');
  const [grams, setGrams] = useState('5');
  const [goalGrams, setGoalGrams] = useState(String(user?.goals.addedSugarLimitGrams ?? 25));

  const loadSugar = useCallback(async () => {
    try {
      const [foodRes, actRes] = await Promise.all([
        apiFetch<{ records: FoodRecord[] }>('/api/records/Food_Tracking'),
        apiFetch<{ records: any[] }>(`/api/records/Daily_Activities?date=${selectedDate}`),
      ]);
      setFoodRows(foodRes.records || []);
      const sf = (actRes.records || []).find((r) => r.type === 'sugar_free');
      setSugarFreeFlag(Boolean(sf && String(sf.completed) === 'true'));
      setSugarFreeId(sf ? sf.id : null);
    } catch (err: any) {
      notify(err.message || 'Could not load sugar history.', 'error');
    }
  }, [selectedDate, notify]);

  useEffect(() => {
    loadSugar();
  }, [loadSugar]);

  if (!user) return null;

  const todayRows = foodRows.filter((r) => r.date === selectedDate);
  const addedSugarTotal = todayRows.reduce((s, r) => s + Number(r.added_sugar_g || 0), 0);
  const naturalSugarTotal = todayRows.reduce((s, r) => s + Number(r.natural_sugar_g || 0), 0);
  const sweetsCount = todayRows.filter((r) => r.sugar_source === 'sweet').length;
  const sodaCount = todayRows.filter((r) => r.sugar_source === 'soft_drink').length;
  const limitG = user.goals.addedSugarLimitGrams || 25;
  const pctUsed = Math.min(100, Math.round((addedSugarTotal / Math.max(1, limitG)) * 100));

  const toggleSugarFreeDay = async () => {
    try {
      if (sugarFreeId) {
        await apiFetch(`/api/records/Daily_Activities/${sugarFreeId}`, {
          method: 'PATCH',
          body: JSON.stringify({ completed: !sugarFreeFlag }),
        });
      } else {
        await apiFetch('/api/records/Daily_Activities', {
          method: 'POST',
          body: JSON.stringify({
            date: selectedDate,
            type: 'sugar_free',
            ref_id: 'sugar_free_day',
            title: 'Sugar-Free Day Pledge',
            completed: true,
            time: '21:00',
            value: 1,
            unit: 'day',
          }),
        });
      }
      await loadSugar();
      await refreshDashboard();
      notify(!sugarFreeFlag ? 'Marked as a Sugar-Free Day!' : 'Sugar-Free flag updated.');
    } catch (err: any) {
      notify(err.message || 'Could not update sugar-free status.', 'error');
    }
  };

  const handleLogSugarEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const g = Number(grams) || 0;
    const isNatural = source === 'whole_fruit';
    try {
      await apiFetch('/api/records/Food_Tracking', {
        method: 'POST',
        body: JSON.stringify({
          date: selectedDate,
          meal_type: 'Evening snacks',
          food_name: itemName.trim() || 'Sugar / Sweet Entry',
          category: isNatural ? 'Fruits' : 'Other foods',
          diet_type: 'Vegetarian',
          quantity: 1,
          unit: 'serving',
          meal_time: '16:30',
          calories: Math.round(g * 4),
          protein_g: 0,
          carbs_g: g,
          fat_g: 0,
          fibre_g: isNatural ? 2.5 : 0,
          fruit_servings: isNatural ? 1 : 0,
          veg_servings: 0,
          added_sugar_g: isNatural ? 0 : g,
          natural_sugar_g: isNatural ? g : 0,
          sugar_source: source,
          notes: 'Logged from Sugar Tracker',
        }),
      });
      setItemName('');
      await loadSugar();
      await refreshDashboard();
      notify('Sugar entry logged.');
    } catch (err: any) {
      notify(err.message || 'Could not log sugar entry.', 'error');
    }
  };

  const handleSaveLimit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(goalGrams);
    if (!Number.isFinite(n) || n < 0 || n > 150) {
      notify('Enter a valid daily added sugar limit (0–150g).', 'error');
      return;
    }
    await updateProfile({ goals: { ...user.goals, addedSugarLimitGrams: n } });
    await refreshDashboard();
    notify(`Daily added sugar limit updated to ${n}g.`);
  };

  const handleDelete = async (r: FoodRecord) => {
    const ok = await confirmAction({
      title: 'Delete sugar entry?',
      message: `Remove "${r.food_name}"?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    await apiFetch(`/api/records/Food_Tracking/${r.id}`, { method: 'DELETE' });
    await loadSugar();
    await refreshDashboard();
    notify('Entry deleted.');
  };

  // Weekly 7-day added sugar totals
  const anchor = new Date(`${selectedDate}T12:00:00Z`);
  const weekDays: Array<{ date: string; added: number; natural: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(anchor);
    d.setUTCDate(d.getUTCDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const dayRows = foodRows.filter((r) => r.date === iso);
    weekDays.push({
      date: iso,
      added: dayRows.reduce((s, r) => s + Number(r.added_sugar_g || 0), 0),
      natural: dayRows.reduce((s, r) => s + Number(r.natural_sugar_g || 0), 0),
    });
  }

  return (
    <div className="space-y-6">
      <PageBanner
        icon={<CandyOff className="w-6 h-6" />}
        title="Added Sugar & Fruit Sugar Control"
        subtitle={`Monitor added sweets and sodas separately from whole fruit sugars for ${selectedDate}.`}
        metricLabel="Added Sugar Today"
        metricValue={`${addedSugarTotal.toFixed(1)} / ${limitG} g`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Added Sugar vs Whole Fruit</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
                Whole fruit sugars are tracked separately from added sugar limits.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleSugarFreeDay}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold border ${
                sugarFreeFlag ? 'text-white' : ''
              }`}
              style={{
                background: sugarFreeFlag ? '#16a34a' : 'var(--hl-surface-muted)',
                borderColor: sugarFreeFlag ? 'transparent' : 'var(--hl-border)',
              }}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {sugarFreeFlag ? 'Sugar-Free Day ✓' : 'Mark Sugar-Free'}
            </button>
          </div>

          <div className="flex items-center gap-6">
            <ProgressRing
              percent={pctUsed}
              size={124}
              strokeWidth={11}
              color={addedSugarTotal <= limitG ? 'var(--hl-secondary)' : '#dc2626'}
              label={`${addedSugarTotal.toFixed(1)}g`}
              sublabel={`of ${limitG}g limit`}
            />
            <div className="space-y-2 text-xs">
              <div>
                <span style={{ color: 'var(--hl-text-muted)' }}>Added Sugar Today:</span>{' '}
                <strong className="tabular-nums">{addedSugarTotal.toFixed(1)} g</strong>
              </div>
              <div>
                <span style={{ color: 'var(--hl-text-muted)' }}>Natural Fruit Sugar:</span>{' '}
                <strong className="tabular-nums text-emerald-600">{naturalSugarTotal.toFixed(1)} g</strong>
              </div>
              <div>
                <span style={{ color: 'var(--hl-text-muted)' }}>Sweets / Soft Drinks:</span>{' '}
                <strong className="tabular-nums">{sweetsCount} sweets · {sodaCount} sodas</strong>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveLimit} className="pt-4 border-t flex items-end gap-3" style={{ borderColor: 'var(--hl-border)' }}>
            <div className="flex-1">
              <label className="block text-xs font-semibold mb-1">Daily Added Sugar Limit (g)</label>
              <input
                type="number"
                min="0"
                max="150"
                value={goalGrams}
                onChange={(e) => setGoalGrams(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border px-3 py-1.5 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>
            <button
              type="submit"
              className="min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--hl-primary)' }}
            >
              Save Goal
            </button>
          </form>
        </Card>

        <Card className="lg:col-span-7 space-y-5">
          <h3 className="text-base font-bold">Log Sugar, Sweet, Soft Drink, or Whole Fruit</h3>
          <form onSubmit={handleLogSugarEntry} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Source Category</label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as SugarSource)}
                className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              >
                <option value="added_sugar">Added Sugar (Tea/Coffee)</option>
                <option value="sweet">Indian Sweet / Dessert</option>
                <option value="soft_drink">Soft Drink / Packaged Juice</option>
                <option value="whole_fruit">Whole Fruit (Natural Sugar)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Item Name</label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="Tea with 1 tsp sugar / Mango"
                className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Sugar Amount (g)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={grams}
                onChange={(e) => setGrams(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="min-h-[42px] inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold text-white"
                style={{ background: 'var(--hl-gradient)' }}
              >
                <Plus className="w-4 h-4" />
                Log Sugar Item
              </button>
            </div>
          </form>

          <div className="pt-4 border-t" style={{ borderColor: 'var(--hl-border)' }}>
            <div className="text-xs font-semibold mb-3" style={{ color: 'var(--hl-text-muted)' }}>
              7-Day Added Sugar Progress (Target ≤ {limitG}g/day)
            </div>
            <div className="grid grid-cols-7 gap-2 items-end h-32">
              {weekDays.map((w) => {
                const barPct = Math.min(100, Math.round((w.added / Math.max(1, limitG * 1.5)) * 100));
                const over = w.added > limitG;
                return (
                  <div key={w.date} className="flex flex-col items-center h-full justify-end gap-1.5">
                    <span className="text-[10px] tabular-nums">{w.added}g</span>
                    <div className="w-full max-w-[30px] flex-1 rounded-xl flex items-end p-0.5" style={{ backgroundColor: 'var(--hl-surface-muted)' }}>
                      <div
                        className="w-full rounded-lg"
                        style={{
                          height: `${Math.max(8, barPct)}%`,
                          backgroundColor: over ? '#dc2626' : 'var(--hl-secondary)',
                        }}
                      />
                    </div>
                    <span className="text-[10px] font-mono">{w.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <h3 className="text-base font-bold mb-4">Daily Sugar Log · {selectedDate}</h3>
        {todayRows.filter((r) => Number(r.added_sugar_g) > 0 || Number(r.natural_sugar_g) > 0).length === 0 ? (
          <EmptyState
            icon={<CandyOff className="w-6 h-6" />}
            title="Zero sugar entries recorded today"
            description="Great start! Log whole fruits or any added sweets/beverages to track your intake."
          />
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--hl-border)' }}>
            {todayRows
              .filter((r) => Number(r.added_sugar_g) > 0 || Number(r.natural_sugar_g) > 0)
              .map((r) => (
                <div key={r.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-bold">{r.food_name}</div>
                    <div className="text-xs tabular-nums" style={{ color: 'var(--hl-text-muted)' }}>
                      {r.sugar_source === 'whole_fruit'
                        ? `Natural fruit sugar: ${r.natural_sugar_g}g`
                        : `Added sugar (${r.sugar_source.replace('_', ' ')}): ${r.added_sugar_g}g`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(r)}
                    className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"
                    aria-label="Delete sugar entry"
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
