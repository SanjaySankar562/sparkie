import type { CuisineId } from '@/services/recipes/cuisines';

export const DIETS = ['vegan', 'vegetarian', 'eggetarian', 'nonveg'] as const;
export type Diet = (typeof DIETS)[number];
export type DietPreference = 'any' | Diet;

export const FOOD_CATEGORIES = [
  'breakfast', 'lunch', 'dinner', 'snacks', 'desserts', 'drinks', 'light', 'full', 'special',
] as const;
export type FoodCategory = (typeof FOOD_CATEGORIES)[number];

export const SNACK_TYPES = [
  'morning', 'evening', 'tea-time', 'late-night', 'street', 'healthy',
  'fried', 'baked', 'sweet', 'savoury', 'party', 'quick',
] as const;
export type SnackType = (typeof SNACK_TYPES)[number];

export const OCCASIONS = [
  'morning', 'breakfast', 'brunch', 'lunch', 'afternoon', 'evening',
  'tea-time', 'dinner', 'late-night', 'party', 'festival',
] as const;
export type Occasion = (typeof OCCASIONS)[number];

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const EQUIPMENT = ['stove', 'oven', 'pressure-cooker', 'blender', 'steamer'] as const;
export type Equipment = (typeof EQUIPMENT)[number];

export const UNITS = ['g', 'ml', 'tsp', 'tbsp', 'cup', 'pc', 'clove', 'pinch', 'sprig', 'slice', 'inch', 'bunch'] as const;
export type Unit = (typeof UNITS)[number];

/** Rough relative cost of cooking at home: 1 = budget, 2 = moderate, 3 = splurge. */
export type CostTier = 1 | 2 | 3;
export type SpiceLevel = 0 | 1 | 2 | 3;
export type DishKind = 'main' | 'snack' | 'dessert' | 'drink' | 'side';

/** Tags that connect a dish to the sides that traditionally go with it. */
export const PAIRING_TAGS = [
  'tiffin', 'biryani', 'flatbread', 'curry', 'indo-chinese', 'pasta', 'pizza', 'burger',
  'pancakes', 'tea-snack', 'fried-snack', 'dip-snack', 'sandwich', 'tortilla', 'mezze',
  'appam', 'paratha', 'breakfast-drink', 'variety-rice', 'rice-bowl', 'bread-dip',
] as const;
export type PairingTag = (typeof PAIRING_TAGS)[number];

export interface RecipeIngredient {
  id: string;
  qty?: number;
  unit?: Unit;
  optional?: boolean;
}

export interface Recipe {
  id: string;
  name: string;
  emoji: string;
  /** English Wikipedia article title used to look up a photo. */
  wiki?: string;
  description: string;
  kind: DishKind;
  categories: FoodCategory[];
  snackTypes: SnackType[];
  occasions: Occasion[];
  cuisine: CuisineId;
  diet: Diet;
  glutenFree: boolean;
  dairyFree: boolean;
  /** Hands-on preparation minutes (waiting time such as soaking goes in advanceNote). */
  prepMin: number;
  cookMin: number;
  difficulty: Difficulty;
  cost: CostTier;
  equipment: Equipment[];
  spice: SpiceLevel;
  healthy: boolean;
  servings: number;
  ingredients: RecipeIngredient[];
  steps: string[];
  advanceNote?: string;
  /** Kinds of sides this dish is traditionally served with. Empty = complete on its own. */
  pairingTags: PairingTag[];
  /** When this recipe can accompany other dishes: why it pairs well, per tag. */
  pairsWith: Partial<Record<PairingTag, string>>;
}

export const DIET_RANK: Record<Diet, number> = { vegan: 0, vegetarian: 1, eggetarian: 2, nonveg: 3 };
