import type { CostTier, DietPreference, Difficulty, Equipment, FoodCategory, Occasion, SnackType } from '@/types/food';
import type { Option } from '@/components/ui/choice';
import { CUISINES, INDIAN_CUISINES, INTERNATIONAL_CUISINES, cuisineInfo, type CuisineId } from '@/services/recipes/cuisines';

export const DIET_OPTIONS: Option<DietPreference>[] = [
  { value: 'any', label: 'No preference' },
  { value: 'vegetarian', label: 'Vegetarian', emoji: '🥦' },
  { value: 'nonveg', label: 'Non-veg', emoji: '🍗' },
  { value: 'vegan', label: 'Vegan', emoji: '🌱' },
  { value: 'eggetarian', label: 'Eggetarian', emoji: '🥚' },
];

export const DIET_LABEL: Record<string, string> = {
  vegan: 'Vegan',
  vegetarian: 'Vegetarian',
  eggetarian: 'Eggetarian',
  nonveg: 'Non-veg',
  any: 'Any diet',
};

export const DIET_DOT: Record<string, string> = {
  vegan: 'bg-emerald-500',
  vegetarian: 'bg-green-600',
  eggetarian: 'bg-amber-500',
  nonveg: 'bg-red-600',
};

export const CATEGORY_OPTIONS: Option<FoodCategory>[] = [
  { value: 'breakfast', label: 'Breakfast', emoji: '🌅' },
  { value: 'lunch', label: 'Lunch', emoji: '🍱' },
  { value: 'dinner', label: 'Dinner', emoji: '🌙' },
  { value: 'snacks', label: 'Snacks', emoji: '🥨' },
  { value: 'desserts', label: 'Desserts', emoji: '🍮' },
  { value: 'drinks', label: 'Drinks', emoji: '🥤' },
  { value: 'light', label: 'Light meals', emoji: '🥗' },
  { value: 'full', label: 'Full meals', emoji: '🍛' },
  { value: 'special', label: 'Special occasion', emoji: '🎉' },
];

export const SNACK_TYPE_OPTIONS: Option<SnackType>[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'evening', label: 'Evening' },
  { value: 'tea-time', label: 'Tea-time' },
  { value: 'late-night', label: 'Late-night' },
  { value: 'street', label: 'Street food' },
  { value: 'healthy', label: 'Healthy' },
  { value: 'fried', label: 'Fried' },
  { value: 'baked', label: 'Baked' },
  { value: 'sweet', label: 'Sweet' },
  { value: 'savoury', label: 'Savoury' },
  { value: 'party', label: 'Party' },
  { value: 'quick', label: 'Quick & easy' },
];

export const OCCASION_OPTIONS: Option<Occasion>[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'brunch', label: 'Brunch' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
  { value: 'tea-time', label: 'Tea time' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'late-night', label: 'Late night' },
  { value: 'party', label: 'Party' },
  { value: 'festival', label: 'Festival' },
];

export const DIFFICULTY_OPTIONS: Option<Difficulty>[] = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  stove: 'Stove',
  oven: 'Oven',
  'pressure-cooker': 'Pressure cooker',
  blender: 'Blender / mixer',
  steamer: 'Steamer / idli stand',
};

export const COST_LABEL: Record<CostTier, string> = { 1: '₹ Budget', 2: '₹₹ Moderate', 3: '₹₹₹ Splurge' };

export const INDIAN_CUISINE_OPTIONS: Option<string>[] = INDIAN_CUISINES.map((c) => ({ value: c.id, label: c.label }));
export const INTERNATIONAL_CUISINE_OPTIONS: Option<string>[] = INTERNATIONAL_CUISINES.map((c) => ({ value: c.id, label: c.label }));

export function cuisineLabel(id: CuisineId): string {
  const c = cuisineInfo(id);
  if (c.country === 'Worldwide') return 'International';
  if (c.id === 'indian') return 'Indian';
  return `${c.label} · ${c.country}`;
}

export function labelFor<T extends string>(options: readonly Option<T>[], value: T): string {
  return options.find((o) => o.value === value)?.label ?? value;
}

export const ALL_CUISINE_LABELS: Record<string, string> = Object.fromEntries(CUISINES.map((c) => [c.id, c.label]));

export const SPICE_LABEL = ['Not spicy', 'Mild', 'Spicy', 'Very spicy'] as const;
