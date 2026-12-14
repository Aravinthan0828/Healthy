export type Gender = 'male' | 'female' | 'other';
export type ThemePreset = 'theme_a' | 'theme_b';

export type WorksheetName =
  | 'Users'
  | 'Daily_Activities'
  | 'Water_Tracking'
  | 'Food_Tracking'
  | 'Exercise_Tracking'
  | 'Sleep_Tracking'
  | 'Body_Tracking'
  | 'Custom_Habits'
  | 'Notifications'
  | 'Daily_Reports';

export const WORKSHEET_NAMES: WorksheetName[] = [
  'Users',
  'Daily_Activities',
  'Water_Tracking',
  'Food_Tracking',
  'Exercise_Tracking',
  'Sleep_Tracking',
  'Body_Tracking',
  'Custom_Habits',
  'Notifications',
  'Daily_Reports',
];

export interface UserGoals {
  waterLitres: number;
  exerciseMinutes: number;
  proteinGrams: number;
  fruitServings: number;
  vegServings: number;
  sleepHours: number;
  addedSugarLimitGrams: number;
  caloriesTarget: number;
}

export interface UserPrivacy {
  shareWeightInReports: boolean;
  shareBodyMeasurements: boolean;
  allowLocalReminders: boolean;
}

export interface UserProfile {
  id: string;
  user_id: string;
  full_name: string;
  dob: string;
  age: number;
  mobile: string;
  gender: Gender;
  email: string;
  theme_preset: ThemePreset;
  dark_mode: boolean;
  timezone: string;
  profile_picture: string;
  goals: UserGoals;
  privacy: UserPrivacy;
  apps_script_url?: string;
  created_at: string;
  updated_at: string;
}

export interface BaseRecord {
  id: string;
  user_id: string;
  date: string; // YYYY-MM-DD in user's timezone
  created_at: string;
  updated_at: string;
}

export interface WaterRecord extends BaseRecord {
  amount_ml: number;
  time: string; // HH:mm
  goal_litres: number;
  notes: string;
}

export type ExerciseIntensity = 'Low' | 'Moderate' | 'Vigorous';

export interface ExerciseRecord extends BaseRecord {
  activity_name: string;
  category: string;
  start_time: string;
  end_time: string;
  duration_min: number;
  intensity: ExerciseIntensity;
  calories_est: number;
  notes: string;
}

export type MealType =
  | 'Breakfast'
  | 'Morning snacks'
  | 'Lunch'
  | 'Evening snacks'
  | 'Dinner';

export type FoodCategory =
  | 'Fruits'
  | 'Vegetables'
  | 'Protein sources'
  | 'Grains'
  | 'Dairy'
  | 'Nuts and seeds'
  | 'Other foods';

export type DietType = 'Vegetarian' | 'Non-Vegetarian' | 'Vegan';

export type SugarSource =
  | 'none'
  | 'added_sugar'
  | 'sweet'
  | 'soft_drink'
  | 'whole_fruit';

export interface FoodRecord extends BaseRecord {
  meal_type: MealType;
  food_name: string;
  category: FoodCategory;
  diet_type: DietType;
  quantity: number;
  unit: string;
  meal_time: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fibre_g: number;
  fruit_servings: number;
  veg_servings: number;
  added_sugar_g: number;
  natural_sugar_g: number;
  sugar_source: SugarSource;
  notes: string;
}

export type SleepQuality = 'Poor' | 'Fair' | 'Good' | 'Excellent';

export interface SleepRecord extends BaseRecord {
  bedtime: string; // HH:mm
  wakeup_time: string; // HH:mm
  duration_min: number;
  quality: SleepQuality;
  interruptions: number;
  notes: string;
}

export interface BodyRecord extends BaseRecord {
  height_cm: number;
  weight_kg: number;
  bmi: number;
  waist_cm: number;
  chest_cm: number;
  hip_cm: number;
  arm_cm: number;
  notes: string;
}

export interface CustomHabit extends BaseRecord {
  title: string;
  category: string;
  target_time: string;
  is_predefined: boolean;
  active: boolean;
}

export interface DailyActivityRecord extends BaseRecord {
  type: 'habit' | 'sugar_free' | 'note';
  ref_id: string;
  title: string;
  completed: boolean;
  time: string;
  value: number;
  unit: string;
  notes: string;
}

export interface NotificationSetting extends BaseRecord {
  reminder_key: string;
  title: string;
  time: string; // HH:mm
  enabled: boolean;
  frequency: 'daily' | 'hourly' | 'weekdays' | 'every_30m' | 'window_10m';
  channel: 'browser' | 'in_app';
}

export interface DailyReportRecord extends BaseRecord {
  completion_pct: number;
  water_ml: number;
  exercise_min: number;
  protein_g: number;
  fruit_servings: number;
  veg_servings: number;
  added_sugar_g: number;
  sleep_min: number;
  habits_done: number;
  habits_total: number;
  weight_kg: number | null;
  meals_logged: string[];
  summary_json: string;
}

export interface DashboardSummary {
  date: string;
  completionPct: number;
  waterMl: number;
  waterGoalMl: number;
  exerciseMin: number;
  exerciseGoalMin: number;
  caloriesIn: number;
  caloriesBurned: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  fruitServings: number;
  vegServings: number;
  sleepMin: number;
  addedSugarG: number;
  naturalSugarG: number;
  sugarFreeDay: boolean;
  mealsStatus: {
    breakfast: boolean;
    lunch: boolean;
    dinner: boolean;
  };
  habitsDone: number;
  habitsTotal: number;
  latestWeightKg: number | null;
  streakDays: number;
  weeklyChallengeProgress: number;
}

export const DEFAULT_GOALS: UserGoals = {
  waterLitres: 3.0,
  exerciseMinutes: 45,
  proteinGrams: 75,
  fruitServings: 2,
  vegServings: 4,
  sleepHours: 8,
  addedSugarLimitGrams: 25,
  caloriesTarget: 2100,
};

export const DEFAULT_PRIVACY: UserPrivacy = {
  shareWeightInReports: true,
  shareBodyMeasurements: true,
  allowLocalReminders: true,
};

export const PREDEFINED_HABITS: Array<{
  title: string;
  category: string;
  target_time: string;
}> = [
  { title: 'Morning wake-up', category: 'Morning', target_time: '06:00' },
  { title: 'Brushing teeth', category: 'Hygiene', target_time: '06:15' },
  { title: 'Bathing', category: 'Hygiene', target_time: '07:00' },
  { title: 'Morning walk', category: 'Movement', target_time: '06:30' },
  { title: 'Exercise', category: 'Fitness', target_time: '07:30' },
  { title: 'Meditation', category: 'Mindfulness', target_time: '07:15' },
  { title: 'Drinking water', category: 'Hydration', target_time: '08:00' },
  { title: 'Healthy breakfast', category: 'Nutrition', target_time: '08:30' },
  { title: 'Healthy lunch', category: 'Nutrition', target_time: '13:00' },
  { title: 'Healthy dinner', category: 'Nutrition', target_time: '20:00' },
  { title: 'Avoiding excess sugar', category: 'Nutrition', target_time: '21:00' },
  { title: 'Reading', category: 'Growth', target_time: '21:30' },
  { title: 'Spending time with family', category: 'Family', target_time: '19:30' },
  { title: 'Reducing screen time', category: 'Wellbeing', target_time: '22:00' },
  { title: 'Going to bed on time', category: 'Sleep', target_time: '22:00' },
];

export const PREDEFINED_REMINDERS: Array<{
  reminder_key: string;
  title: string;
  time: string;
  frequency: 'daily' | 'hourly' | 'weekdays' | 'every_30m' | 'window_10m';
}> = [
  { reminder_key: 'wake_up', title: 'Wake-up & Morning Hydration', time: '06:00', frequency: 'daily' },
  { reminder_key: 'water', title: 'Drink Water (Every 30 mins)', time: '06:30', frequency: 'every_30m' },
  { reminder_key: 'breakfast', title: 'Breakfast Reminder (8:00–10:00 AM · every 10m until logged)', time: '08:00', frequency: 'window_10m' },
  { reminder_key: 'lunch', title: 'Lunch Reminder (12:30–2:00 PM · every 10m until logged)', time: '12:30', frequency: 'window_10m' },
  { reminder_key: 'dinner', title: 'Dinner Reminder (7:00–9:00 PM · every 10m until logged)', time: '19:00', frequency: 'window_10m' },
  { reminder_key: 'exercise', title: 'Daily Exercise & Movement', time: '07:00', frequency: 'daily' },
  { reminder_key: 'fruits_veggies', title: 'Fruits & Vegetables Serving', time: '16:30', frequency: 'daily' },
  { reminder_key: 'meditation', title: 'Mindful Meditation Break', time: '07:30', frequency: 'daily' },
  { reminder_key: 'bathing', title: 'Refreshing Bath & Hygiene', time: '07:45', frequency: 'daily' },
  { reminder_key: 'bedtime', title: "It's time to sleep and keep good health!", time: '22:00', frequency: 'daily' },
  { reminder_key: 'daily_report', title: 'Submit & Share Daily Report', time: '21:15', frequency: 'daily' },
];

export interface FoodCatalogItem {
  id: string;
  name: string;
  category: FoodCategory;
  dietType: DietType;
  defaultUnit: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fibre_g: number;
  fruit_servings: number;
  veg_servings: number;
  added_sugar_g: number;
  natural_sugar_g: number;
  sugar_source: SugarSource;
  recommendedMeals: MealType[];
}

export const INDIAN_FOOD_CATALOG: FoodCatalogItem[] = [
  {
    id: 'idli_sambar',
    name: 'Steamed Idli with Vegetable Sambar (2 pcs)',
    category: 'Grains',
    dietType: 'Vegetarian',
    defaultUnit: 'plate',
    calories: 245,
    protein_g: 8,
    carbs_g: 45,
    fat_g: 3,
    fibre_g: 4.5,
    fruit_servings: 0,
    veg_servings: 1,
    added_sugar_g: 0,
    natural_sugar_g: 2,
    sugar_source: 'none',
    recommendedMeals: ['Breakfast', 'Dinner'],
  },
  {
    id: 'masala_poha',
    name: 'Vegetable Poha with Peanuts',
    category: 'Grains',
    dietType: 'Vegan',
    defaultUnit: 'bowl',
    calories: 270,
    protein_g: 6.5,
    carbs_g: 44,
    fat_g: 7.5,
    fibre_g: 3.5,
    fruit_servings: 0,
    veg_servings: 1,
    added_sugar_g: 0,
    natural_sugar_g: 1.5,
    sugar_source: 'none',
    recommendedMeals: ['Breakfast', 'Evening snacks'],
  },
  {
    id: 'moong_chilla',
    name: 'Moong Dal Chilla with Mint Chutney (2 pcs)',
    category: 'Protein sources',
    dietType: 'Vegan',
    defaultUnit: 'serving',
    calories: 260,
    protein_g: 15,
    carbs_g: 34,
    fat_g: 6,
    fibre_g: 6,
    fruit_servings: 0,
    veg_servings: 0.5,
    added_sugar_g: 0,
    natural_sugar_g: 1,
    sugar_source: 'none',
    recommendedMeals: ['Breakfast', 'Evening snacks'],
  },
  {
    id: 'paneer_bhurji',
    name: 'Homemade Paneer Bhurji (100g)',
    category: 'Dairy',
    dietType: 'Vegetarian',
    defaultUnit: 'bowl',
    calories: 295,
    protein_g: 19,
    carbs_g: 6,
    fat_g: 21,
    fibre_g: 1.5,
    fruit_servings: 0,
    veg_servings: 1,
    added_sugar_g: 0,
    natural_sugar_g: 2,
    sugar_source: 'none',
    recommendedMeals: ['Breakfast', 'Lunch', 'Dinner'],
  },
  {
    id: 'egg_bhurji',
    name: 'Masala Egg Bhurji (2 whole eggs)',
    category: 'Protein sources',
    dietType: 'Non-Vegetarian',
    defaultUnit: 'serving',
    calories: 210,
    protein_g: 14,
    carbs_g: 4,
    fat_g: 15,
    fibre_g: 1,
    fruit_servings: 0,
    veg_servings: 0.5,
    added_sugar_g: 0,
    natural_sugar_g: 1,
    sugar_source: 'none',
    recommendedMeals: ['Breakfast', 'Dinner'],
  },
  {
    id: 'dal_tadka',
    name: 'Yellow Dal Tadka (1 bowl)',
    category: 'Protein sources',
    dietType: 'Vegetarian',
    defaultUnit: 'bowl',
    calories: 195,
    protein_g: 10.5,
    carbs_g: 27,
    fat_g: 5,
    fibre_g: 5.5,
    fruit_servings: 0,
    veg_servings: 0.5,
    added_sugar_g: 0,
    natural_sugar_g: 1.5,
    sugar_source: 'none',
    recommendedMeals: ['Lunch', 'Dinner'],
  },
  {
    id: 'rajma_bowl',
    name: 'Rajma Masala with Brown Rice (1 bowl)',
    category: 'Protein sources',
    dietType: 'Vegan',
    defaultUnit: 'bowl',
    calories: 375,
    protein_g: 14,
    carbs_g: 64,
    fat_g: 6.5,
    fibre_g: 10,
    fruit_servings: 0,
    veg_servings: 1,
    added_sugar_g: 0,
    natural_sugar_g: 2,
    sugar_source: 'none',
    recommendedMeals: ['Lunch'],
  },
  {
    id: 'whole_wheat_roti',
    name: 'Whole Wheat Phulka / Chapati (2 pcs)',
    category: 'Grains',
    dietType: 'Vegan',
    defaultUnit: '2 pcs',
    calories: 170,
    protein_g: 6,
    carbs_g: 34,
    fat_g: 1.5,
    fibre_g: 5,
    fruit_servings: 0,
    veg_servings: 0,
    added_sugar_g: 0,
    natural_sugar_g: 0.5,
    sugar_source: 'none',
    recommendedMeals: ['Lunch', 'Dinner'],
  },
  {
    id: 'grilled_chicken_tikka',
    name: 'Tandoori Grilled Chicken Breast (150g)',
    category: 'Protein sources',
    dietType: 'Non-Vegetarian',
    defaultUnit: 'serving',
    calories: 255,
    protein_g: 36,
    carbs_g: 4,
    fat_g: 9.5,
    fibre_g: 0.5,
    fruit_servings: 0,
    veg_servings: 0.5,
    added_sugar_g: 0,
    natural_sugar_g: 0.5,
    sugar_source: 'none',
    recommendedMeals: ['Lunch', 'Dinner'],
  },
  {
    id: 'fish_curry_kerala',
    name: 'Homestyle Fish Curry (150g)',
    category: 'Protein sources',
    dietType: 'Non-Vegetarian',
    defaultUnit: 'bowl',
    calories: 265,
    protein_g: 28,
    carbs_g: 6,
    fat_g: 14,
    fibre_g: 1.5,
    fruit_servings: 0,
    veg_servings: 0.5,
    added_sugar_g: 0,
    natural_sugar_g: 1,
    sugar_source: 'none',
    recommendedMeals: ['Lunch', 'Dinner'],
  },
  {
    id: 'palak_paneer',
    name: 'Palak Paneer (1 bowl)',
    category: 'Vegetables',
    dietType: 'Vegetarian',
    defaultUnit: 'bowl',
    calories: 280,
    protein_g: 15,
    carbs_g: 10,
    fat_g: 20,
    fibre_g: 4.5,
    fruit_servings: 0,
    veg_servings: 2,
    added_sugar_g: 0,
    natural_sugar_g: 2,
    sugar_source: 'none',
    recommendedMeals: ['Lunch', 'Dinner'],
  },
  {
    id: 'kachumber_salad',
    name: 'Fresh Cucumber Tomato Carrot Salad',
    category: 'Vegetables',
    dietType: 'Vegan',
    defaultUnit: 'bowl',
    calories: 55,
    protein_g: 2,
    carbs_g: 11,
    fat_g: 0.5,
    fibre_g: 3.5,
    fruit_servings: 0,
    veg_servings: 2,
    added_sugar_g: 0,
    natural_sugar_g: 4,
    sugar_source: 'none',
    recommendedMeals: ['Lunch', 'Dinner'],
  },
  {
    id: 'sprouts_chaat',
    name: 'Moong Sprouts & Pomegranate Chaat',
    category: 'Protein sources',
    dietType: 'Vegan',
    defaultUnit: 'bowl',
    calories: 165,
    protein_g: 11,
    carbs_g: 26,
    fat_g: 1.5,
    fibre_g: 6.5,
    fruit_servings: 0.5,
    veg_servings: 1,
    added_sugar_g: 0,
    natural_sugar_g: 5,
    sugar_source: 'whole_fruit',
    recommendedMeals: ['Morning snacks', 'Evening snacks'],
  },
  {
    id: 'curd_bowl',
    name: 'Plain Probiotic Curd / Dahi (150g)',
    category: 'Dairy',
    dietType: 'Vegetarian',
    defaultUnit: 'cup',
    calories: 95,
    protein_g: 6,
    carbs_g: 7,
    fat_g: 4.5,
    fibre_g: 0,
    fruit_servings: 0,
    veg_servings: 0,
    added_sugar_g: 0,
    natural_sugar_g: 5,
    sugar_source: 'none',
    recommendedMeals: ['Lunch', 'Morning snacks'],
  },
  {
    id: 'almonds_walnuts',
    name: 'Soaked Almonds & Walnuts (10 pcs)',
    category: 'Nuts and seeds',
    dietType: 'Vegan',
    defaultUnit: 'handful',
    calories: 110,
    protein_g: 3.5,
    carbs_g: 3,
    fat_g: 9.5,
    fibre_g: 2,
    fruit_servings: 0,
    veg_servings: 0,
    added_sugar_g: 0,
    natural_sugar_g: 0.5,
    sugar_source: 'none',
    recommendedMeals: ['Morning snacks', 'Breakfast'],
  },
  {
    id: 'fresh_papaya_apple',
    name: 'Fresh Papaya & Guava Bowl (150g)',
    category: 'Fruits',
    dietType: 'Vegan',
    defaultUnit: 'bowl',
    calories: 85,
    protein_g: 1.5,
    carbs_g: 20,
    fat_g: 0.5,
    fibre_g: 4.5,
    fruit_servings: 1.5,
    veg_servings: 0,
    added_sugar_g: 0,
    natural_sugar_g: 13,
    sugar_source: 'whole_fruit',
    recommendedMeals: ['Morning snacks', 'Breakfast', 'Evening snacks'],
  },
  {
    id: 'banana_whole',
    name: 'Whole Ripe Banana (1 medium)',
    category: 'Fruits',
    dietType: 'Vegan',
    defaultUnit: 'piece',
    calories: 105,
    protein_g: 1.3,
    carbs_g: 27,
    fat_g: 0.4,
    fibre_g: 3.1,
    fruit_servings: 1,
    veg_servings: 0,
    added_sugar_g: 0,
    natural_sugar_g: 14,
    sugar_source: 'whole_fruit',
    recommendedMeals: ['Breakfast', 'Morning snacks', 'Evening snacks'],
  },
  {
    id: 'masala_chai_sugar',
    name: 'Masala Chai with 1 tsp Added Sugar',
    category: 'Other foods',
    dietType: 'Vegetarian',
    defaultUnit: 'cup',
    calories: 78,
    protein_g: 2,
    carbs_g: 11,
    fat_g: 2.5,
    fibre_g: 0,
    fruit_servings: 0,
    veg_servings: 0,
    added_sugar_g: 5,
    natural_sugar_g: 3,
    sugar_source: 'added_sugar',
    recommendedMeals: ['Morning snacks', 'Evening snacks'],
  },
  {
    id: 'indian_sweet_laddu',
    name: 'Indian Mithai / Besan Laddu (1 pc)',
    category: 'Other foods',
    dietType: 'Vegetarian',
    defaultUnit: 'piece',
    calories: 185,
    protein_g: 3,
    carbs_g: 24,
    fat_g: 9,
    fibre_g: 1,
    fruit_servings: 0,
    veg_servings: 0,
    added_sugar_g: 14,
    natural_sugar_g: 0,
    sugar_source: 'sweet',
    recommendedMeals: ['Evening snacks'],
  },
  {
    id: 'soft_drink_can',
    name: 'Sweetened Soft Drink / Soda (250 ml)',
    category: 'Other foods',
    dietType: 'Vegan',
    defaultUnit: 'glass',
    calories: 108,
    protein_g: 0,
    carbs_g: 27,
    fat_g: 0,
    fibre_g: 0,
    fruit_servings: 0,
    veg_servings: 0,
    added_sugar_g: 27,
    natural_sugar_g: 0,
    sugar_source: 'soft_drink',
    recommendedMeals: ['Evening snacks'],
  },
];

export const HEALTHY_INDIAN_MEAL_IDEAS: Array<{
  meal: MealType;
  title: string;
  description: string;
  dietType: DietType;
  highlights: string;
}> = [
  {
    meal: 'Breakfast',
    title: 'Protein-Rich Moong Chilla + Soaked Almonds',
    description: 'Two golden moong dal chillas with mint-coriander chutney and 6 soaked almonds.',
    dietType: 'Vegan',
    highlights: '~18g protein · High fibre · Zero added sugar',
  },
  {
    meal: 'Breakfast',
    title: 'Idli Sambar & Fresh Papaya',
    description: 'Steamed fermented idlis paired with drumstick-carrot sambar and a bowl of papaya.',
    dietType: 'Vegetarian',
    highlights: 'Gut-friendly · 1.5 fruit servings · Balanced carbs',
  },
  {
    meal: 'Lunch',
    title: 'Dal Tadka, 2 Phulkas, Curd & Kachumber',
    description: 'Homestyle yellow dal, two whole-wheat rotis, probiotic dahi, and fresh cucumber-tomato salad.',
    dietType: 'Vegetarian',
    highlights: 'Complete amino profile · 2 veg servings',
  },
  {
    meal: 'Lunch',
    title: 'Tandoori Chicken, Brown Rice & Kachumber',
    description: '150g grilled chicken breast with steamed brown rice and crisp lemon-herb salad.',
    dietType: 'Non-Vegetarian',
    highlights: '~38g protein · Sustained afternoon energy',
  },
  {
    meal: 'Evening snacks',
    title: 'Moong Sprouts & Pomegranate Chaat',
    description: 'Crunchy boiled sprouts tossed with onion, tomato, chaat masala, and pomegranate.',
    dietType: 'Vegan',
    highlights: 'Natural fruit antioxidants · Craving buster',
  },
  {
    meal: 'Dinner',
    title: 'Palak Paneer / Egg Bhurji & 2 Phulkas',
    description: 'Light iron-rich spinach paneer or spiced egg bhurji with two soft chapatis at least 2 hours before sleep.',
    dietType: 'Vegetarian',
    highlights: 'Light evening digestion · Restful sleep support',
  },
];

export const DAILY_MOTIVATIONS: Array<{
  quote: string;
  reminder: string;
  familyNote: string;
  goalTip: string;
}> = [
  {
    quote: "Don't skip today. Your future self will thank you.",
    reminder: 'Take care of your body, eat healthy, drink water, exercise and enjoy time with your family.',
    familyNote: 'Someone who cares about you is waiting to see your progress. Complete your activities and share your daily report.',
    goalTip: 'Small steps today. A healthier tomorrow!',
  },
  {
    quote: 'Consistency beats intensity every single week.',
    reminder: 'Start with a glass of water, 20 minutes of movement, and a nourishing breakfast.',
    familyNote: 'Your energy lifts up the entire home around you. Show up for yourself and your loved ones today.',
    goalTip: 'Aim for 80%+ daily completion before bedtime!',
  },
  {
    quote: 'Every mindful meal and glass of water is a vote for your strength.',
    reminder: 'Choose whole fruits over added sweets and step outside for fresh sunlight.',
    familyNote: 'Share your evening walk or dinner table without screens—healthy habits grow stronger together.',
    goalTip: 'Keep added sugar under your daily limit today.',
  },
  {
    quote: 'Discipline is self-respect in motion.',
    reminder: 'Log your meals honestly, honor your rest hours, and stretch between work blocks.',
    familyNote: 'The people who love you want to see you thriving for decades to come.',
    goalTip: 'Log all 3 main meals + 30 minutes of active movement.',
  },
  {
    quote: 'Take care of your body—it is the only place you have to live.',
    reminder: 'Hydrate early, prioritize protein and colorful vegetables, and wind down on time tonight.',
    familyNote: 'Send your daily report tonight to celebrate another strong day with family.',
    goalTip: 'Target 7–8 hours of quality sleep tonight.',
  },
];

export function formatDateInTz(date: Date, timeZone = 'Asia/Kolkata'): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
    const m = parts.find((p) => p.type === 'month')?.value ?? '01';
    const d = parts.find((p) => p.type === 'day')?.value ?? '01';
    return `${y}-${m}-${d}`;
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function calculateAgeFromDob(dob: string): number {
  if (!dob) return 0;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return 0;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return Math.max(0, age);
}

export function calculateSleepMinutes(bedtime: string, wakeup: string): number {
  const [bh, bm] = bedtime.split(':').map(Number);
  const [wh, wm] = wakeup.split(':').map(Number);
  if ([bh, bm, wh, wm].some((n) => Number.isNaN(n))) return 0;
  const bedMins = bh * 60 + bm;
  let wakeMins = wh * 60 + wm;
  if (wakeMins <= bedMins) {
    wakeMins += 24 * 60;
  }
  return wakeMins - bedMins;
}
