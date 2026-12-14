import { Gender, ThemePreset } from '../shared/types';

export const THEME_IMAGES = {
  theme_a: {
    hero: '/src/assets/images/theme_a_hero_fitness_1797220517915.jpg',
    avatar: '/src/assets/images/avatar_male_default_1797220519688.jpg',
    breakfast: '/src/assets/images/indian_healthy_breakfast_1797220521833.jpg',
    lunch: '/src/assets/images/indian_healthy_lunch_1797220520905.jpg',
  },
  theme_b: {
    hero: '/src/assets/images/theme_b_hero_fitness_1797220519231.jpg',
    avatar: '/src/assets/images/avatar_female_default_1797220520078.jpg',
    breakfast: '/src/assets/images/indian_healthy_breakfast_1797220521833.jpg',
    lunch: '/src/assets/images/indian_healthy_lunch_1797220520905.jpg',
  },
} as const;

export const THEME_META: Record<
  ThemePreset,
  {
    name: string;
    subtitle: string;
    palette: string[];
    primaryHex: string;
    accentHex: string;
    secondaryHex: string;
  }
> = {
  theme_a: {
    name: 'Theme A — Ocean Navy & Teal',
    subtitle: 'Navy Blue · Royal Blue · Teal · Crisp White',
    palette: ['#0F2942', '#2563EB', '#0D9488', '#FFFFFF'],
    primaryHex: '#0F2942',
    accentHex: '#2563EB',
    secondaryHex: '#0D9488',
  },
  theme_b: {
    name: 'Theme B — Rose & Lavender',
    subtitle: 'Pink · Lavender · Purple · Crisp White',
    palette: ['#DB2777', '#A855F7', '#7C3AED', '#FFFFFF'],
    primaryHex: '#7C3AED',
    accentHex: '#DB2777',
    secondaryHex: '#A855F7',
  },
};

export function applyThemeToDocument(theme: ThemePreset, darkMode: boolean) {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  if (darkMode) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute(
      'content',
      darkMode ? '#09111F' : THEME_META[theme].primaryHex
    );
  }
}

export function getSuggestedThemeForGender(gender: Gender): ThemePreset {
  return gender === 'female' ? 'theme_b' : 'theme_a';
}

export function getDefaultAvatar(gender: Gender, theme: ThemePreset): string {
  if (gender === 'female') return THEME_IMAGES.theme_b.avatar;
  if (gender === 'male') return THEME_IMAGES.theme_a.avatar;
  return THEME_IMAGES[theme].avatar;
}
