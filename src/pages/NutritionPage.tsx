import React, { useCallback, useEffect, useState } from 'react';
import { Info, Plus, Search, Trash2, Utensils } from 'lucide-react';
import {
  DietType,
  FoodCatalogItem,
  FoodCategory,
  FoodRecord,
  HEALTHY_INDIAN_MEAL_IDEAS,
  INDIAN_FOOD_CATALOG,
  MealType,
  SugarSource,
} from '../shared/types';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { THEME_IMAGES } from '../lib/theme';
import { Card, EmptyState, PageBanner, useUIFeedback } from '../components/UI';

const MEAL_SECTIONS: MealType[] = [
  'Breakfast',
  'Morning snacks',
  'Lunch',
  'Evening snacks',
  'Dinner',
];

const FOOD_CATEGORIES: FoodCategory[] = [
  'Fruits',
  'Vegetables',
  'Protein sources',
  'Grains',
  'Dairy',
  'Nuts and seeds',
  'Other foods',
];

export const NutritionPage: React.FC = () => {
  const { user, selectedDate, refreshDashboard } = useAuth();
  const { notify, confirmAction } = useUIFeedback();

  const [records, setRecords] = useState<FoodRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeMeal, setActiveMeal] = useState<MealType>('Breakfast');
  const [dietFilter, setDietFilter] = useState<'All' | DietType>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | FoodCategory>('All');
  const [search, setSearch] = useState('');
  const [showCustomForm, setShowCustomForm] = useState(false);

  // Manual / Custom food form state
  const [foodName, setFoodName] = useState('');
  const [category, setCategory] = useState<FoodCategory>('Protein sources');
  const [dietType, setDietType] = useState<DietType>('Vegetarian');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('serving');
  const [mealTime, setMealTime] = useState('08:30');
  const [calories, setCalories] = useState('220');
  const [protein, setProtein] = useState('10');
  const [carbs, setCarbs] = useState('28');
  const [fat, setFat] = useState('6');
  const [fibre, setFibre] = useState('4');
  const [fruitServings, setFruitServings] = useState('0');
  const [vegServings, setVegServings] = useState('1');
  const [addedSugar, setAddedSugar] = useState('0');
  const [naturalSugar, setNaturalSugar] = useState('2');
  const [sugarSource, setSugarSource] = useState<SugarSource>('none');

  const loadFood = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ records: FoodRecord[] }>(
        `/api/records/Food_Tracking?date=${selectedDate}`
      );
      setRecords(res.records || []);
    } catch (err: any) {
      notify(err.message || 'Could not load nutrition records.', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, notify]);

  useEffect(() => {
    loadFood();
  }, [loadFood]);

  if (!user) return null;

  const logCatalogItem = async (item: FoodCatalogItem, mult = 1) => {
    const defaultTimeMap: Record<MealType, string> = {
      Breakfast: '08:30',
      'Morning snacks': '11:00',
      Lunch: '13:15',
      'Evening snacks': '17:00',
      Dinner: '20:00',
    };
    try {
      await apiFetch('/api/records/Food_Tracking', {
        method: 'POST',
        body: JSON.stringify({
          date: selectedDate,
          meal_type: activeMeal,
          food_name: item.name,
          category: item.category,
          diet_type: item.dietType,
          quantity: mult,
          unit: item.defaultUnit,
          meal_time: defaultTimeMap[activeMeal],
          calories: Math.round(item.calories * mult),
          protein_g: Math.round(item.protein_g * mult * 10) / 10,
          carbs_g: Math.round(item.carbs_g * mult * 10) / 10,
          fat_g: Math.round(item.fat_g * mult * 10) / 10,
          fibre_g: Math.round(item.fibre_g * mult * 10) / 10,
          fruit_servings: Math.round(item.fruit_servings * mult * 10) / 10,
          veg_servings: Math.round(item.veg_servings * mult * 10) / 10,
          added_sugar_g: Math.round(item.added_sugar_g * mult * 10) / 10,
          natural_sugar_g: Math.round(item.natural_sugar_g * mult * 10) / 10,
          sugar_source: item.sugar_source,
          notes: 'From Indian Food Catalog',
        }),
      });
      await loadFood();
      await refreshDashboard();
      notify(`Added ${item.name} to ${activeMeal}.`);
    } catch (err: any) {
      notify(err.message || 'Could not log food.', 'error');
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/records/Food_Tracking', {
        method: 'POST',
        body: JSON.stringify({
          date: selectedDate,
          meal_type: activeMeal,
          food_name: foodName,
          category,
          diet_type: dietType,
          quantity: Number(quantity) || 1,
          unit,
          meal_time: mealTime,
          calories: Number(calories) || 0,
          protein_g: Number(protein) || 0,
          carbs_g: Number(carbs) || 0,
          fat_g: Number(fat) || 0,
          fibre_g: Number(fibre) || 0,
          fruit_servings: Number(fruitServings) || 0,
          veg_servings: Number(vegServings) || 0,
          added_sugar_g: Number(addedSugar) || 0,
          natural_sugar_g: Number(naturalSugar) || 0,
          sugar_source: sugarSource,
          notes: 'Custom meal entry',
        }),
      });
      setFoodName('');
      setShowCustomForm(false);
      await loadFood();
      await refreshDashboard();
      notify(`Logged ${foodName} to ${activeMeal}.`);
    } catch (err: any) {
      notify(err.message || 'Could not save food item.', 'error');
    }
  };

  const handleDelete = async (rec: FoodRecord) => {
    const ok = await confirmAction({
      title: 'Delete food item?',
      message: `Remove "${rec.food_name}" from ${rec.meal_type}?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    await apiFetch(`/api/records/Food_Tracking/${rec.id}`, { method: 'DELETE' });
    await loadFood();
    await refreshDashboard();
    notify('Food entry removed.');
  };

  const filteredCatalog = INDIAN_FOOD_CATALOG.filter((item) => {
    if (dietFilter !== 'All' && item.dietType !== dietFilter) return false;
    if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
    if (search.trim() && !item.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const totals = records.reduce(
    (acc, r) => ({
      cal: acc.cal + Number(r.calories || 0),
      pro: acc.pro + Number(r.protein_g || 0),
      carb: acc.carb + Number(r.carbs_g || 0),
      fat: acc.fat + Number(r.fat_g || 0),
      fib: acc.fib + Number(r.fibre_g || 0),
      fruit: acc.fruit + Number(r.fruit_servings || 0),
      veg: acc.veg + Number(r.veg_servings || 0),
    }),
    { cal: 0, pro: 0, carb: 0, fat: 0, fib: 0, fruit: 0, veg: 0 }
  );

  return (
    <div className="space-y-6">
      <PageBanner
        icon={<Utensils className="w-6 h-6" />}
        title="Food & Indian Nutrition"
        subtitle={`Log balanced vegetarian & non-veg meals, macros, fruit, and vegetable servings for ${selectedDate}.`}
        metricLabel="Estimated Today"
        metricValue={`${Math.round(totals.cal)} kcal · ${totals.pro.toFixed(0)}g P`}
      />

      {/* Disclaimer & Summary Strip */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Food & Indian Nutrition Tracker</h2>
            <p className="text-xs mt-1 inline-flex items-center gap-1.5" style={{ color: 'var(--hl-text-muted)' }}>
              <Info className="w-3.5 h-3.5 shrink-0" />
              Nutritional figures are standard dietary estimates for personal awareness, not medically verified clinical measurements.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCustomForm(!showCustomForm)}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
            style={{ background: 'var(--hl-gradient)' }}
          >
            <Plus className="w-4 h-4" />
            {showCustomForm ? 'Close Custom Form' : 'Add Custom Food'}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-center">
          {[
            ['Est. Calories', `${Math.round(totals.cal)} kcal`, 'var(--hl-accent)'],
            ['Protein', `${totals.pro.toFixed(1)} g`, 'var(--hl-accent)'],
            ['Carbs', `${totals.carb.toFixed(1)} g`, '#d97706'],
            ['Fat', `${totals.fat.toFixed(1)} g`, 'var(--hl-secondary)'],
            ['Fibre', `${totals.fib.toFixed(1)} g`, '#10b981'],
            ['Fruit Servings', `${totals.fruit.toFixed(1)}`, '#f59e0b'],
            ['Veg Servings', `${totals.veg.toFixed(1)}`, '#059669'],
          ].map(([lbl, val, accentColor]) => (
            <div
              key={lbl}
              className="rounded-2xl border p-3"
              style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-canvas)' }}
            >
              <div className="text-[11px]" style={{ color: 'var(--hl-text-muted)' }}>{lbl}</div>
              <div className="mt-1 text-sm font-extrabold tabular-nums" style={{ color: accentColor }}>{val}</div>
            </div>
          ))}
        </div>

        {totals.pro + totals.carb + totals.fat > 0 && (
          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold" style={{ color: 'var(--hl-text-muted)' }}>
              <span>Macro Ratio Balance (Carbs · Protein · Fat)</span>
              <span className="tabular-nums">
                {Math.round(totals.cal)} / {user.goals.caloriesTarget} kcal target
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full overflow-hidden flex gap-0.5" style={{ backgroundColor: 'var(--hl-ring-track)' }}>
              <div
                className="h-full bg-amber-500 transition-all duration-500"
                style={{ width: `${(totals.carb / (totals.pro + totals.carb + totals.fat)) * 100}%` }}
              />
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${(totals.pro / (totals.pro + totals.carb + totals.fat)) * 100}%`,
                  backgroundColor: 'var(--hl-accent)',
                }}
              />
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${(totals.fat / (totals.pro + totals.carb + totals.fat)) * 100}%`,
                  backgroundColor: 'var(--hl-secondary)',
                }}
              />
            </div>
          </div>
        )}
      </Card>

      {/* Meal Tabs */}
      <div className="flex flex-wrap gap-2">
        {MEAL_SECTIONS.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setActiveMeal(m)}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
              activeMeal === m ? 'text-white' : ''
            }`}
            style={{
              background: activeMeal === m ? 'var(--hl-gradient)' : 'var(--hl-surface)',
              borderColor: activeMeal === m ? 'transparent' : 'var(--hl-border)',
            }}
          >
            {m} ({records.filter((r) => r.meal_type === m).length})
          </button>
        ))}
      </div>

      {/* Custom Food Entry Form */}
      {showCustomForm && (
        <Card>
          <h3 className="text-base font-bold mb-4">Add Custom Food to {activeMeal}</h3>
          <form onSubmit={handleCustomSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Food Name *</label>
              <input
                type="text"
                required
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
                placeholder="Homemade Millet Dosa / Chicken Salad"
                className="w-full min-h-[40px] rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FoodCategory)}
                className="w-full min-h-[40px] rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              >
                {FOOD_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Diet Type</label>
              <select
                value={dietType}
                onChange={(e) => setDietType(e.target.value as DietType)}
                className="w-full min-h-[40px] rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              >
                <option value="Vegetarian">Vegetarian</option>
                <option value="Non-Vegetarian">Non-Vegetarian</option>
                <option value="Vegan">Vegan</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Quantity & Unit</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.5"
                  min="0.1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-20 min-h-[40px] rounded-xl border px-2 py-2 text-sm tabular-nums"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="flex-1 min-h-[40px] rounded-xl border px-2 py-2 text-sm"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Meal Time</label>
              <input
                type="time"
                value={mealTime}
                onChange={(e) => setMealTime(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Calories (est.)</label>
              <input
                type="number"
                min="0"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Protein (g)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Carbs (g)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Fat (g)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={fat}
                onChange={(e) => setFat(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Fibre (g)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={fibre}
                onChange={(e) => setFibre(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Fruit / Veg Servings</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  placeholder="Fruit"
                  value={fruitServings}
                  onChange={(e) => setFruitServings(e.target.value)}
                  className="w-1/2 min-h-[40px] rounded-xl border px-2 py-2 text-sm tabular-nums"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  placeholder="Veg"
                  value={vegServings}
                  onChange={(e) => setVegServings(e.target.value)}
                  className="w-1/2 min-h-[40px] rounded-xl border px-2 py-2 text-sm tabular-nums"
                  style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Added Sugar (g)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={addedSugar}
                onChange={(e) => setAddedSugar(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Natural Sugar (g)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={naturalSugar}
                onChange={(e) => setNaturalSugar(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border px-3 py-2 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Sugar Source</label>
              <select
                value={sugarSource}
                onChange={(e) => setSugarSource(e.target.value as SugarSource)}
                className="w-full min-h-[40px] rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              >
                <option value="none">None</option>
                <option value="whole_fruit">Whole Fruit (Natural)</option>
                <option value="added_sugar">Added Sugar</option>
                <option value="sweet">Indian Sweet / Mithai</option>
                <option value="soft_drink">Soft Drink / Soda</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
              <button
                type="submit"
                className="min-h-[42px] rounded-xl px-5 py-2 text-sm font-semibold text-white"
                style={{ background: 'var(--hl-gradient)' }}
              >
                Save to {activeMeal}
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* Main Split: Quick Catalog + Logged Meals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold">Indian Vegetarian & Non-Veg Catalog</h3>
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Vegetarian', 'Non-Vegetarian', 'Vegan'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDietFilter(d)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                    dietFilter === d ? 'text-white' : ''
                  }`}
                  style={{
                    background: dietFilter === d ? 'var(--hl-primary)' : 'var(--hl-canvas)',
                    borderColor: dietFilter === d ? 'transparent' : 'var(--hl-border)',
                  }}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search idli, paneer, chicken, papaya..."
                className="w-full min-h-[40px] rounded-xl border pl-9 pr-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | FoodCategory)}
              className="w-full min-h-[40px] rounded-xl border px-3 py-2 text-sm"
              style={{ backgroundColor: 'var(--hl-canvas)', borderColor: 'var(--hl-border)' }}
            >
              <option value="All">All 7 Food Categories</option>
              {FOOD_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="divide-y max-h-[440px] overflow-y-auto pr-1" style={{ borderColor: 'var(--hl-border)' }}>
            {filteredCatalog.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">{item.name}</div>
                  <div className="text-xs mt-0.5 tabular-nums" style={{ color: 'var(--hl-text-muted)' }}>
                    {item.category} · {item.dietType} · ~{item.calories} kcal · {item.protein_g}g P · {item.fibre_g}g Fib
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => logCatalogItem(item, 1)}
                  className="min-h-[36px] shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
                  style={{ backgroundColor: 'var(--hl-accent)' }}
                >
                  + Add
                </button>
              </div>
            ))}
          </div>
        </Card>

        <div className="lg:col-span-5 space-y-6">
          {/* Active Meal Logged Items */}
          <Card>
            <h3 className="text-base font-bold mb-3">Logged in {activeMeal}</h3>
            {loading ? (
              <div className="h-24 rounded-2xl animate-pulse" style={{ backgroundColor: 'var(--hl-surface-muted)' }} />
            ) : records.filter((r) => r.meal_type === activeMeal).length === 0 ? (
              <EmptyState
                icon={<Utensils className="w-5 h-5" />}
                title={`No ${activeMeal.toLowerCase()} logged yet`}
                description="Click + Add next to any Indian food item or create a custom entry."
              />
            ) : (
              <div className="divide-y" style={{ borderColor: 'var(--hl-border)' }}>
                {records
                  .filter((r) => r.meal_type === activeMeal)
                  .map((r) => (
                    <div key={r.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate">{r.food_name}</div>
                        <div className="text-xs tabular-nums" style={{ color: 'var(--hl-text-muted)' }}>
                          {r.meal_time} · {r.calories} kcal · {r.protein_g}g protein
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDelete(r)}
                        className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"
                        aria-label="Delete food entry"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </Card>

          {/* Healthy Indian Meal Suggestions with Food Photography */}
          <Card className="space-y-4">
            <h3 className="text-base font-bold">Healthy Indian Meal Ideas</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl overflow-hidden border" style={{ borderColor: 'var(--hl-border)' }}>
                <img
                  src={THEME_IMAGES.theme_a.breakfast}
                  alt="Healthy Indian breakfast idli sambar fruit bowl"
                  referrerPolicy="no-referrer"
                  className="h-24 w-full object-cover"
                />
                <div className="p-2 text-[11px] font-semibold">Idli, Sambar & Fruit</div>
              </div>
              <div className="rounded-2xl overflow-hidden border" style={{ borderColor: 'var(--hl-border)' }}>
                <img
                  src={THEME_IMAGES.theme_a.lunch}
                  alt="Balanced Indian thali with dal, brown rice, paneer, and salad"
                  referrerPolicy="no-referrer"
                  className="h-24 w-full object-cover"
                />
                <div className="p-2 text-[11px] font-semibold">Dal, Paneer & Salad</div>
              </div>
            </div>
            <div className="space-y-2.5">
              {HEALTHY_INDIAN_MEAL_IDEAS.slice(0, 4).map((idea, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border p-3 text-xs"
                  style={{ borderColor: 'var(--hl-border)', backgroundColor: 'var(--hl-canvas)' }}
                >
                  <div className="font-bold">
                    {idea.meal}: {idea.title}
                  </div>
                  <div className="mt-0.5" style={{ color: 'var(--hl-text-muted)' }}>
                    {idea.description}
                  </div>
                  <div className="mt-1 font-semibold" style={{ color: 'var(--hl-secondary)' }}>
                    {idea.highlights}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
