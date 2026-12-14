(function (global) {
  'use strict';

  var WORKSHEET_NAMES = [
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

  var DEFAULT_GOALS = {
    waterLitres: 3.0,
    exerciseMinutes: 45,
    proteinGrams: 75,
    fruitServings: 2,
    vegServings: 4,
    sleepHours: 8,
    addedSugarLimitGrams: 25,
    caloriesTarget: 2100,
  };

  var DEFAULT_PRIVACY = {
    shareWeightInReports: true,
    shareBodyMeasurements: true,
    allowLocalReminders: true,
  };

  var SHARED_PUBLIC_URL =
    'https://ais-pre-qjvngwzvtri3f7y3qt42oi-920069367131.asia-northeast1.run.app';

  var DEFAULT_APPS_SCRIPT_URL =
    'https://script.google.com/macros/s/AKfycbzpnN_DC0qa9E-rifacBddElzR3OjAq9KLKnwzz3E1cdHyL1YdvGjmQehDGAtDMFq7V/exec';

  var PREDEFINED_HABITS = [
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

  var PREDEFINED_REMINDERS = [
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

  var INDIAN_FOOD_CATALOG = [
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

  var HEALTHY_INDIAN_MEAL_IDEAS = [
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

  var DAILY_MOTIVATIONS = [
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

  var EXERCISE_PRESETS = [
    'Walking',
    'Running',
    'Cycling',
    'Yoga',
    'Stretching',
    'Gym',
    'Strength training',
    'Home workouts',
    'Meditation',
    'Custom exercise',
  ];

  var MEAL_SECTIONS = [
    'Breakfast',
    'Morning snacks',
    'Lunch',
    'Evening snacks',
    'Dinner',
  ];

  var FOOD_CATEGORIES = [
    'Fruits',
    'Vegetables',
    'Protein sources',
    'Grains',
    'Dairy',
    'Nuts and seeds',
    'Other foods',
  ];

  var SHARE_FIELDS = [
    { key: 'completion', label: 'Overall Completion %', defaultOn: true },
    { key: 'water', label: 'Water Consumption', defaultOn: true },
    { key: 'exercise', label: 'Exercise Duration', defaultOn: true },
    { key: 'protein', label: 'Protein Intake', defaultOn: true },
    { key: 'produce', label: 'Fruits & Vegetables', defaultOn: true },
    { key: 'sugar', label: 'Sugar Consumption', defaultOn: true },
    { key: 'meals', label: 'Breakfast, Lunch & Dinner', defaultOn: true },
    { key: 'sleep', label: 'Sleep Duration', defaultOn: true },
    { key: 'habits', label: 'Daily Habits', defaultOn: true },
    { key: 'weight', label: 'Weight (when recorded)', defaultOn: false },
  ];

  var TIMEZONES = [
    'Asia/Kolkata',
    'Asia/Dubai',
    'Asia/Singapore',
    'Europe/London',
    'America/New_York',
    'America/Los_Angeles',
    'Australia/Sydney',
  ];

  var THEME_IMAGES = {
    theme_a: {
      hero: './assets/images/theme_a_hero_fitness_1797220517915.jpg',
      avatar: './assets/images/avatar_male_default_1797220519688.jpg',
      breakfast: './assets/images/indian_healthy_breakfast_1797220521833.jpg',
      lunch: './assets/images/indian_healthy_lunch_1797220520905.jpg',
    },
    theme_b: {
      hero: './assets/images/theme_b_hero_fitness_1797220519231.jpg',
      avatar: './assets/images/avatar_female_default_1797220520078.jpg',
      breakfast: './assets/images/indian_healthy_breakfast_1797220521833.jpg',
      lunch: './assets/images/indian_healthy_lunch_1797220520905.jpg',
    },
  };

  var THEME_META = {
    theme_b: {
      name: 'Blush Rose — Light Pink',
      subtitle: 'Light Pink · Soft Rose · Sakura · Warm White',
      palette: ['#FFF0F6', '#F472B6', '#DB2777', '#BE185D'],
      primaryHex: '#BE185D',
      accentHex: '#DB2777',
      secondaryHex: '#F472B6',
    },
    theme_a: {
      name: 'Ocean Navy & Teal',
      subtitle: 'Navy Blue · Royal Blue · Teal · Crisp White',
      palette: ['#0F2942', '#2563EB', '#0D9488', '#FFFFFF'],
      primaryHex: '#0F2942',
      accentHex: '#2563EB',
      secondaryHex: '#0D9488',
    },
  };

  var NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard', icon: 'layoutDashboard', group: 'Core' },
    { id: 'activities', label: 'Daily Activities', icon: 'activity', group: 'Core' },
    { id: 'water', label: 'Water Tracker', icon: 'droplets', group: 'Trackers' },
    { id: 'exercise', label: 'Exercise Tracker', icon: 'dumbbell', group: 'Trackers' },
    { id: 'nutrition', label: 'Food & Nutrition', icon: 'utensils', group: 'Trackers' },
    { id: 'sugar', label: 'Sugar Tracker', icon: 'candyOff', group: 'Trackers' },
    { id: 'sleep', label: 'Sleep Tracker', icon: 'bed', group: 'Trackers' },
    { id: 'habits', label: 'Habit Tracker', icon: 'checkSquare', group: 'Trackers' },
    { id: 'body', label: 'Body Measurements', icon: 'ruler', group: 'Trackers' },
    { id: 'reports', label: 'Reports & Analytics', icon: 'barChart', group: 'Insights' },
    { id: 'notifications', label: 'Notifications', icon: 'bell', group: 'Insights' },
    { id: 'profile', label: 'User Profile', icon: 'user', group: 'Insights' },
    { id: 'settings', label: 'Settings', icon: 'settings', group: 'Insights' },
  ];

  var GOOGLE_APPS_SCRIPT_CODE = [
    '/**',
    ' * ============================================================================',
    ' * HEALTHY LIFE — GOOGLE APPS SCRIPT BACKEND (Code.gs)',
    ' * ============================================================================',
    ' * Setup Instructions:',
    ' * 1. Open Google Sheets (https://sheets.new) and name it "Healthy Life Database".',
    ' * 2. Click Extensions -> Apps Script.',
    ' * 3. Delete any code in Code.gs and paste this entire script.',
    ' * 4. (Optional Security) Click Project Settings (gear icon) -> Script Properties',
    ' *    -> Add Property: Key = API_SECRET, Value = your-secret-passphrase.',
    ' * 5. Click Deploy -> New deployment -> Select type: "Web app":',
    ' *      - Execute as: "Me"',
    ' *      - Who has access: "Anyone"',
    ' * 6. Copy the Web App URL (https://script.google.com/macros/s/.../exec)',
    ' *    and paste it in Healthy Life -> Settings -> Google Sheets Sync.',
    ' */',
    '',
    'const WORKSHEETS = [',
    "  'Users',",
    "  'Daily_Activities',",
    "  'Water_Tracking',",
    "  'Food_Tracking',",
    "  'Exercise_Tracking',",
    "  'Sleep_Tracking',",
    "  'Body_Tracking',",
    "  'Custom_Habits',",
    "  'Notifications',",
    "  'Daily_Reports',",
    '];',
    '',
    'const DEFAULT_HEADERS = {',
    "  Users: ['id', 'user_id', 'full_name', 'dob', 'age', 'mobile', 'gender', 'email', 'theme_preset', 'dark_mode', 'timezone', 'created_at', 'updated_at'],",
    "  Daily_Activities: ['id', 'user_id', 'date', 'type', 'ref_id', 'title', 'completed', 'time', 'value', 'unit', 'notes', 'created_at', 'updated_at'],",
    "  Water_Tracking: ['id', 'user_id', 'date', 'amount_ml', 'time', 'goal_litres', 'notes', 'created_at', 'updated_at'],",
    "  Food_Tracking: ['id', 'user_id', 'date', 'meal_type', 'food_name', 'category', 'diet_type', 'quantity', 'unit', 'meal_time', 'calories', 'protein_g', 'carbs_g', 'fat_g', 'fibre_g', 'fruit_servings', 'veg_servings', 'added_sugar_g', 'natural_sugar_g', 'sugar_source', 'notes', 'created_at', 'updated_at'],",
    "  Exercise_Tracking: ['id', 'user_id', 'date', 'activity_name', 'category', 'start_time', 'end_time', 'duration_min', 'intensity', 'calories_est', 'notes', 'created_at', 'updated_at'],",
    "  Sleep_Tracking: ['id', 'user_id', 'date', 'bedtime', 'wakeup_time', 'duration_min', 'quality', 'interruptions', 'notes', 'created_at', 'updated_at'],",
    "  Body_Tracking: ['id', 'user_id', 'date', 'height_cm', 'weight_kg', 'bmi', 'waist_cm', 'chest_cm', 'hip_cm', 'arm_cm', 'notes', 'created_at', 'updated_at'],",
    "  Custom_Habits: ['id', 'user_id', 'date', 'title', 'category', 'target_time', 'is_predefined', 'active', 'created_at', 'updated_at'],",
    "  Notifications: ['id', 'user_id', 'date', 'reminder_key', 'title', 'time', 'enabled', 'frequency', 'channel', 'created_at', 'updated_at'],",
    "  Daily_Reports: ['id', 'user_id', 'date', 'completion_pct', 'water_ml', 'exercise_min', 'protein_g', 'fruit_servings', 'veg_servings', 'added_sugar_g', 'sleep_min', 'habits_done', 'habits_total', 'weight_kg', 'meals_logged', 'summary_json', 'created_at', 'updated_at'],",
    '};',
    '',
    'function setupAllWorksheets() {',
    '  return getSpreadsheet();',
    '}',
    '',
    'function getSpreadsheet() {',
    '  const ss = SpreadsheetApp.getActiveSpreadsheet();',
    '  WORKSHEETS.forEach(function (name) {',
    '    var sheet = ss.getSheetByName(name);',
    '    if (!sheet) sheet = ss.insertSheet(name);',
    '    if (sheet.getLastRow() === 0 && DEFAULT_HEADERS[name]) {',
    '      var headers = DEFAULT_HEADERS[name];',
    '      sheet.appendRow(headers);',
    "      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');",
    '      sheet.setFrozenRows(1);',
    '    }',
    '  });',
    '  return ss;',
    '}',
    '',
    'function doGet() {',
    '  return ContentService.createTextOutput(JSON.stringify({',
    '    ok: true,',
    "    service: 'Healthy Life Google Sheets Backend',",
    '    worksheets: WORKSHEETS,',
    '    timestamp: new Date().toISOString(),',
    '  })).setMimeType(ContentService.MimeType.JSON);',
    '}',
    '',
    'function doPost(e) {',
    '  var lock = LockService.getScriptLock();',
    '  lock.waitLock(15000);',
    '  try {',
    "    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');",
    "    const secret = PropertiesService.getScriptProperties().getProperty('API_SECRET');",
    "    if (secret && body.secret !== secret) throw new Error('Unauthorized');",
    "    if (!body.userId) throw new Error('Missing userId');",
    '    const userId = String(body.userId);',
    '    const ss = getSpreadsheet();',
    "    if ((body.action || 'syncAll') === 'syncAll' && body.sheets) {",
    '      var totalSynced = 0;',
    '      WORKSHEETS.forEach(function (sheetName) {',
    '        var rows = body.sheets[sheetName];',
    '        if (!Array.isArray(rows) || rows.length === 0) return;',
    '        var sheet = ss.getSheetByName(sheetName);',
    '        var existingData = sheet.getDataRange().getValues();',
    '        var headers = existingData[0];',
    "        var idCol = headers.indexOf('id');",
    "        var userCol = headers.indexOf('user_id');",
    '        var rowById = {};',
    '        for (var i = 1; i < existingData.length; i++) {',
    '          if (String(existingData[i][userCol]) === userId) {',
    '            rowById[String(existingData[i][idCol])] = i + 1;',
    '          }',
    '        }',
    '        rows.forEach(function (rawRow) {',
    '          if (String(rawRow.user_id) !== userId) return;',
    '          var values = headers.map(function (h) {',
    '            var v = rawRow[h];',
    "            if (v === undefined || v === null) return '';",
    "            return typeof v === 'object' ? JSON.stringify(v) : v;",
    '          });',
    '          var existingRowNum = rowById[String(rawRow.id)];',
    '          if (existingRowNum) sheet.getRange(existingRowNum, 1, 1, headers.length).setValues([values]);',
    '          else sheet.appendRow(values);',
    '          totalSynced++;',
    '        });',
    '      });',
    '      return ContentService.createTextOutput(JSON.stringify({ ok: true, syncedRows: totalSynced })).setMimeType(ContentService.MimeType.JSON);',
    '    }',
    "    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'Unsupported action' })).setMimeType(ContentService.MimeType.JSON);",
    '  } catch (err) {',
    '    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(ContentService.MimeType.JSON);',
    '  } finally {',
    '    lock.releaseLock();',
    '  }',
    '}',
  ].join('\n');

  var ICON_PATHS = {
    activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    apple: '<path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z"/><path d="M10 2c1 .5 2 2 2 5"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
    barChart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    bed: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    bellRing: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="M4 2C2.8 3.7 2 5.7 2 8"/><path d="M22 8c0-2.3-.8-4.3-2-6"/>',
    calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
    candyOff: '<path d="m8.5 8.5-1 1a4.95 4.95 0 0 0 7 7l1-1"/><path d="M11.843 6.187A4.947 4.947 0 0 1 16.5 7.5a4.947 4.947 0 0 1 1.313 4.657"/><path d="M14 16.5V14"/><path d="M14 6.5v1.843"/><path d="M10 10v7.5"/><path d="m16 7 1-5 1.367.683A3 3 0 0 0 19.708 3H21v1.292a3 3 0 0 0 .317 1.341L22 7l-5 1"/><path d="m8 17-1 5-1.367-.683A3 3 0 0 0 4.292 21H3v-1.292a3 3 0 0 0-.317-1.341L2 17l5-1"/><path d="m2 2 20 20"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    checkSquare: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="m9 12 2 2 4-4"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    droplets: '<path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z"/><path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97"/>',
    dumbbell: '<path d="M14.4 14.4 9.6 9.6"/><path d="M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z"/><path d="m21.5 21.5-1.4-1.4"/><path d="M3.9 3.9 2.5 2.5"/><path d="M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z"/>',
    edit: '<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>',
    externalLink: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
    fileSpreadsheet: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/>',
    fileText: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    fingerprint: '<path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    folderArchive: '<circle cx="15" cy="19" r="2"/><path d="M20.9 19.8A2 2 0 0 0 22 18V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h5.1"/><path d="M15 11v-1"/><path d="M15 17v-2"/>',
    footprints: '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/><path d="M16 17h4"/><path d="M4 13h4"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    keyRound: '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
    layoutDashboard: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    logOut: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
    menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    ruler: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>',
    salad: '<path d="M7 21h10"/><path d="M12 21a9 9 0 0 0 9-9H3a9 9 0 0 0 9 9Z"/><path d="M11.38 12a2.4 2.4 0 0 1-.4-4.77 2.4 2.4 0 0 1 3.2-2.77 2.4 2.4 0 0 1 3.47-.63 2.4 2.4 0 0 1 3.37 3.37 2.4 2.4 0 0 1-1.1 3.7 2.51 2.51 0 0 1 .03 1.1"/><path d="m13 12 4-4"/><path d="M10.9 7.25A3.99 3.99 0 0 0 4 10c0 .73.2 1.41.54 2"/>',
    save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    smartphone: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
    sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    alertTriangle: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    alertCircle: '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    volume2: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    volumeX: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>',
  };

  function iconSvg(name, size, extraClass, styleStr) {
    var s = size || 16;
    var path = ICON_PATHS[name] || ICON_PATHS.activity;
    return (
      '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ' +
      (extraClass ? 'class="' + extraClass + '" ' : '') +
      (styleStr ? 'style="' + styleStr + '" ' : '') +
      '>' + path + '</svg>'
    );
  }

  function escapeHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateInTz(date, timeZone) {
    try {
      var parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: timeZone || 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(date);
      var y = (parts.find(function (p) { return p.type === 'year'; }) || {}).value || '2026';
      var m = (parts.find(function (p) { return p.type === 'month'; }) || {}).value || '01';
      var d = (parts.find(function (p) { return p.type === 'day'; }) || {}).value || '01';
      return y + '-' + m + '-' + d;
    } catch (e) {
      return date.toISOString().slice(0, 10);
    }
  }

  function getCurrentHhmm(timeZone) {
    try {
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: timeZone || 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date());
    } catch (e) {
      return '09:00';
    }
  }

  function calculateAgeFromDob(dob) {
    if (!dob) return 0;
    var birth = new Date(dob);
    if (isNaN(birth.getTime())) return 0;
    var today = new Date();
    var age = today.getFullYear() - birth.getFullYear();
    var m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return Math.max(0, age);
  }

  function calculateSleepMinutes(bedtime, wakeup) {
    var b = String(bedtime || '').split(':').map(Number);
    var w = String(wakeup || '').split(':').map(Number);
    if (b.length < 2 || w.length < 2 || isNaN(b[0]) || isNaN(b[1]) || isNaN(w[0]) || isNaN(w[1])) {
      return 0;
    }
    var bedMins = b[0] * 60 + b[1];
    var wakeMins = w[0] * 60 + w[1];
    if (wakeMins <= bedMins) wakeMins += 24 * 60;
    return wakeMins - bedMins;
  }

  function computeDurationMinutes(start, end) {
    var s = String(start || '').split(':').map(Number);
    var e = String(end || '').split(':').map(Number);
    if (s.length < 2 || e.length < 2 || isNaN(s[0]) || isNaN(s[1]) || isNaN(e[0]) || isNaN(e[1])) {
      return 30;
    }
    var diff = e[0] * 60 + e[1] - (s[0] * 60 + s[1]);
    if (diff <= 0) diff += 24 * 60;
    return Math.min(600, Math.max(1, diff));
  }

  function estimateCalories(category, durationMin, intensity) {
    var basePerMin = {
      Walking: 4,
      Running: 9.5,
      Cycling: 7.5,
      Yoga: 3.5,
      Stretching: 2.5,
      Gym: 6.5,
      'Strength training': 6,
      'Home workouts': 5.5,
      Meditation: 1.3,
      'Custom exercise': 5,
    };
    var mult = intensity === 'Vigorous' ? 1.3 : intensity === 'Low' ? 0.75 : 1;
    return Math.round((basePerMin[category] || 5) * durationMin * mult);
  }

  function getSuggestedThemeForGender(gender) {
    return gender === 'male' ? 'theme_a' : 'theme_b';
  }

  function getDefaultAvatar(gender, theme) {
    if (gender === 'male') return THEME_IMAGES.theme_a.avatar;
    if (gender === 'female') return THEME_IMAGES.theme_b.avatar;
    return (THEME_IMAGES[theme] || THEME_IMAGES.theme_b).avatar;
  }

  function applyThemeToDocument(theme, darkMode) {
    var root = document.documentElement;
    var activeTheme = theme === 'theme_a' ? 'theme_a' : 'theme_b';
    root.setAttribute('data-theme', activeTheme);
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        darkMode ? (activeTheme === 'theme_a' ? '#09111F' : '#190C13') : (THEME_META[activeTheme] || THEME_META.theme_b).accentHex
      );
    }
  }

  function uid(prefix) {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return (prefix || 'id') + '_' + global.crypto.randomUUID().slice(0, 12);
    }
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function validatePassword(pw) {
    var s = String(pw || '');
    var checks = {
      length: s.length >= 8,
      upper: /[A-Z]/.test(s),
      lower: /[a-z]/.test(s),
      number: /[0-9]/.test(s),
      special: /[^A-Za-z0-9]/.test(s),
    };
    var score = (checks.length ? 1 : 0) +
      (checks.upper ? 1 : 0) +
      (checks.lower ? 1 : 0) +
      (checks.number ? 1 : 0) +
      (checks.special ? 1 : 0);
    var label = score <= 1 ? 'Very Weak' : score === 2 ? 'Weak' : score === 3 ? 'Fair' : score === 4 ? 'Good' : 'Strong';
    var error = '';
    if (!checks.length) error = 'Password must be at least 8 characters long.';
    else if (!checks.upper) error = 'Include at least 1 uppercase letter (A-Z).';
    else if (!checks.lower) error = 'Include at least 1 lowercase letter (a-z).';
    else if (!checks.number) error = 'Include at least 1 number (0-9).';
    else if (!checks.special) error = 'Include at least 1 special character (e.g., !@#$%).';
    return {
      valid: score === 5,
      score: score,
      maxScore: 5,
      label: label,
      checks: checks,
      error: error,
    };
  }

  function hhmmToMin(hhmm) {
    var parts = String(hhmm || '').split(':').map(Number);
    if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return -1;
    return parts[0] * 60 + parts[1];
  }

  function getEffectiveReminderConfig(r) {
    var key = String((r && r.reminder_key) || '');
    var freq = String((r && r.frequency) || 'daily');
    var title = String((r && r.title) || 'Wellness Reminder');
    var time = String((r && r.time) || '08:00');
    if (key === 'water') {
      return {
        reminder_key: 'water',
        mode: 'every_30m',
        startMin: 6 * 60,
        endMin: 22 * 60 + 30,
        intervalMin: 30,
        title: 'Time to drink water (+200 ml hydration check-in)',
        scheduleLabel: 'Every 30 mins (06:00 – 22:30)',
        actionType: 'water',
      };
    }
    if (key === 'breakfast') {
      return {
        reminder_key: 'breakfast',
        mode: 'window_10m',
        startMin: 8 * 60,
        endMin: 10 * 60,
        intervalMin: 10,
        mealType: 'Breakfast',
        title: 'Breakfast reminder: log your healthy breakfast to complete today\'s goal',
        scheduleLabel: '08:00 – 10:00 AM · every 10 mins until logged',
        actionType: 'meal',
      };
    }
    if (key === 'lunch') {
      return {
        reminder_key: 'lunch',
        mode: 'window_10m',
        startMin: 12 * 60 + 30,
        endMin: 14 * 60,
        intervalMin: 10,
        mealType: 'Lunch',
        title: 'Lunch reminder: enjoy & log your balanced lunch to pause alerts',
        scheduleLabel: '12:30 – 02:00 PM · every 10 mins until logged',
        actionType: 'meal',
      };
    }
    if (key === 'dinner') {
      return {
        reminder_key: 'dinner',
        mode: 'window_10m',
        startMin: 19 * 60,
        endMin: 21 * 60,
        intervalMin: 10,
        mealType: 'Dinner',
        title: 'Dinner reminder: log your light, nutritious dinner',
        scheduleLabel: '07:00 – 09:00 PM · every 10 mins until logged',
        actionType: 'meal',
      };
    }
    if (key === 'bedtime') {
      var effectiveBedTime = (!r.time || r.time === '22:15') ? '22:00' : r.time;
      return {
        reminder_key: 'bedtime',
        mode: 'daily',
        targetTime: effectiveBedTime,
        title: "It's time to sleep and keep good health!",
        scheduleLabel: 'Daily at ' + effectiveBedTime + ' (10:00 PM)',
        actionType: 'sleep',
      };
    }
    if (freq === 'every_30m') {
      return {
        reminder_key: key,
        mode: 'every_30m',
        startMin: 6 * 60,
        endMin: 22 * 60 + 30,
        intervalMin: 30,
        title: title,
        scheduleLabel: 'Every 30 mins (06:00 – 22:30)',
        actionType: 'none',
      };
    }
    if (freq === 'window_10m') {
      var st = hhmmToMin(time);
      if (st < 0) st = 8 * 60;
      return {
        reminder_key: key,
        mode: 'window_10m',
        startMin: st,
        endMin: Math.min(23 * 60 + 50, st + 120),
        intervalMin: 10,
        title: title,
        scheduleLabel: 'Every 10 mins for 2 hrs from ' + time,
        actionType: 'none',
      };
    }
    if (freq === 'hourly') {
      return {
        reminder_key: key,
        mode: 'hourly',
        startMin: 7 * 60,
        endMin: 22 * 60,
        intervalMin: 60,
        title: title,
        scheduleLabel: 'Hourly (07:00 – 22:00)',
        actionType: 'none',
      };
    }
    return {
      reminder_key: key,
      mode: freq === 'weekdays' ? 'weekdays' : 'daily',
      targetTime: time,
      title: title,
      scheduleLabel: (freq === 'weekdays' ? 'Weekdays' : 'Daily') + ' at ' + time,
      actionType: 'none',
    };
  }

  function evaluateBmiCategory(bmi) {
    var v = Number(bmi) || 0;
    if (v <= 0) return { label: 'N/A', tone: 'var(--hl-text-muted)' };
    if (v < 18.5) return { label: 'Underweight', tone: '#0284c7' };
    if (v < 25) return { label: 'Healthy Range', tone: '#059669' };
    if (v < 30) return { label: 'Overweight', tone: '#d97706' };
    return { label: 'Elevated', tone: '#dc2626' };
  }

  global.HLData = {
    WORKSHEET_NAMES: WORKSHEET_NAMES,
    DEFAULT_GOALS: DEFAULT_GOALS,
    DEFAULT_PRIVACY: DEFAULT_PRIVACY,
    SHARED_PUBLIC_URL: SHARED_PUBLIC_URL,
    DEFAULT_APPS_SCRIPT_URL: DEFAULT_APPS_SCRIPT_URL,
    PREDEFINED_HABITS: PREDEFINED_HABITS,
    PREDEFINED_REMINDERS: PREDEFINED_REMINDERS,
    INDIAN_FOOD_CATALOG: INDIAN_FOOD_CATALOG,
    HEALTHY_INDIAN_MEAL_IDEAS: HEALTHY_INDIAN_MEAL_IDEAS,
    DAILY_MOTIVATIONS: DAILY_MOTIVATIONS,
    EXERCISE_PRESETS: EXERCISE_PRESETS,
    MEAL_SECTIONS: MEAL_SECTIONS,
    FOOD_CATEGORIES: FOOD_CATEGORIES,
    SHARE_FIELDS: SHARE_FIELDS,
    TIMEZONES: TIMEZONES,
    THEME_IMAGES: THEME_IMAGES,
    THEME_META: THEME_META,
    NAV_ITEMS: NAV_ITEMS,
    GOOGLE_APPS_SCRIPT_CODE: GOOGLE_APPS_SCRIPT_CODE,
    iconSvg: iconSvg,
    escapeHtml: escapeHtml,
    formatDateInTz: formatDateInTz,
    getCurrentHhmm: getCurrentHhmm,
    calculateAgeFromDob: calculateAgeFromDob,
    calculateSleepMinutes: calculateSleepMinutes,
    computeDurationMinutes: computeDurationMinutes,
    estimateCalories: estimateCalories,
    getSuggestedThemeForGender: getSuggestedThemeForGender,
    getDefaultAvatar: getDefaultAvatar,
    applyThemeToDocument: applyThemeToDocument,
    uid: uid,
    validatePassword: validatePassword,
    hhmmToMin: hhmmToMin,
    getEffectiveReminderConfig: getEffectiveReminderConfig,
    evaluateBmiCategory: evaluateBmiCategory,
  };
})(window);
