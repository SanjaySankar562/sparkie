import type { CostTier, Diet, DietPreference, Difficulty, Equipment, FoodCategory, Recipe, SnackType } from '@/types/food';
import { DIET_RANK } from '@/types/food';
import type { Exclusions } from '@/types/preferences';
import { cuisineLineage, cuisineMatches } from './cuisines';
import { ingredientInfo } from '@/services/ingredients/catalog';

export interface CookFilters {
  categories: FoodCategory[];
  snackTypes: SnackType[];
  cuisines: string[];
  diet: DietPreference;
  glutenFree: boolean;
  dairyFree: boolean;
  /** Max hands-on prep + cook minutes. */
  maxMinutes: number | null;
  difficulty: Difficulty[];
  maxCost: CostTier;
  missingEquipment: Equipment[];
  spice: 'any' | 'mild' | 'spicy';
  style: 'any' | 'healthy' | 'indulgent';
  fewIngredients: boolean;
  people: number;
}

export const DEFAULT_COOK_FILTERS: CookFilters = {
  categories: [],
  snackTypes: [],
  cuisines: [],
  diet: 'any',
  glutenFree: false,
  dairyFree: false,
  maxMinutes: null,
  difficulty: [],
  maxCost: 3,
  missingEquipment: [],
  spice: 'any',
  style: 'any',
  fewIngredients: false,
  people: 2,
};

/** What the Cook filters offer. Meal sizes, occasions and snack types that repeat a time of day or a taste were dropped (2026-12-18). */
export const COOK_CATEGORIES: readonly FoodCategory[] = ['breakfast', 'lunch', 'dinner', 'snacks', 'desserts', 'drinks'];
export const COOK_SNACK_TYPES: readonly SnackType[] = ['street', 'fried', 'baked', 'party', 'quick'];

/** Saved Cook filters with gaps filled in, and choices the panel no longer offers cleared, so none narrows the wheel unseen. */
export function cookFiltersFrom(saved: Partial<CookFilters> = {}): CookFilters {
  const { occasions: _dropped, ...f } = { ...DEFAULT_COOK_FILTERS, ...saved } as CookFilters & { occasions?: unknown };
  return { ...f, categories: f.categories.filter((c) => COOK_CATEGORIES.includes(c)), snackTypes: f.snackTypes.filter((t) => COOK_SNACK_TYPES.includes(t)) };
}

export const FEW_INGREDIENTS_MAX = 7;

/**
 * Whether a dish fits a diet preference. "nonveg" means the person wants a meat/fish dish;
 * the other preferences are "at most this" (a vegetarian can eat vegan food).
 */
export function dietMatches(dish: Diet, pref: DietPreference): boolean {
  if (pref === 'any') return true;
  if (pref === 'nonveg') return dish === 'nonveg';
  return DIET_RANK[dish] <= DIET_RANK[pref];
}

/** Whether an accompaniment is acceptable for someone with this preference (non-veg eaters accept anything). */
export function dietAllows(item: Diet, pref: DietPreference): boolean {
  if (pref === 'any' || pref === 'nonveg') return true;
  return DIET_RANK[item] <= DIET_RANK[pref];
}

/** Ingredients that count toward "few ingredients" and inventory matching. */
export function coreIngredientIds(recipe: Recipe): string[] {
  const ids = recipe.ingredients.filter((i) => !i.optional && !ingredientInfo(i.id)?.staple).map((i) => i.id);
  return [...new Set(ids)];
}

export function totalMinutes(recipe: Recipe): number {
  return recipe.prepMin + recipe.cookMin;
}

export function isExcluded(recipe: Recipe, ex: Exclusions): boolean {
  if (ex.dishes.includes(recipe.id)) return true;
  if (ex.ingredients.length && recipe.ingredients.some((i) => !i.optional && ex.ingredients.includes(i.id))) return true;
  if (ex.cuisines.length) {
    const lineage = cuisineLineage(recipe.cuisine);
    if (ex.cuisines.some((c) => lineage.has(c))) return true;
  }
  return false;
}

function categoryMatches(recipe: Recipe, f: CookFilters): boolean {
  if (f.categories.length === 0) {
    // No category chosen: snack sub-types still narrow the snack pool if picked.
    return f.snackTypes.length === 0 || recipe.snackTypes.some((t) => f.snackTypes.includes(t));
  }
  return f.categories.some((cat) => {
    if (!recipe.categories.includes(cat)) return false;
    if (cat === 'snacks' && f.snackTypes.length > 0) return recipe.snackTypes.some((t) => f.snackTypes.includes(t));
    return true;
  });
}

export function recipeMatches(recipe: Recipe, f: CookFilters): boolean {
  if (recipe.kind === 'side') return false;
  if (!categoryMatches(recipe, f)) return false;
  if (!cuisineMatches(recipe.cuisine, f.cuisines)) return false;
  if (!dietMatches(recipe.diet, f.diet)) return false;
  if (f.glutenFree && !recipe.glutenFree) return false;
  if (f.dairyFree && !recipe.dairyFree) return false;
  if (f.maxMinutes !== null && totalMinutes(recipe) > f.maxMinutes) return false;
  if (f.difficulty.length && !f.difficulty.includes(recipe.difficulty)) return false;
  if (recipe.cost > f.maxCost) return false;
  if (recipe.equipment.some((e) => f.missingEquipment.includes(e))) return false;
  if (f.spice === 'mild' && recipe.spice > 1) return false;
  if (f.spice === 'spicy' && recipe.spice < 2) return false;
  if (f.style === 'healthy' && !recipe.healthy) return false;
  if (f.style === 'indulgent' && recipe.healthy) return false;
  if (f.fewIngredients && coreIngredientIds(recipe).length > FEW_INGREDIENTS_MAX) return false;
  return true;
}

export function filterRecipes(recipes: readonly Recipe[], f: CookFilters, ex: Exclusions): Recipe[] {
  return recipes.filter((rec) => recipeMatches(rec, f) && !isExcluded(rec, ex));
}

/** Number of filters that differ from the defaults (people count excluded). */
export function countActiveCookFilters(f: CookFilters): number {
  let n = 0;
  n += f.categories.length + f.snackTypes.length + f.cuisines.length;
  n += f.difficulty.length + f.missingEquipment.length;
  if (f.diet !== 'any') n++;
  if (f.glutenFree) n++;
  if (f.dairyFree) n++;
  if (f.maxMinutes !== null) n++;
  if (f.maxCost !== 3) n++;
  if (f.spice !== 'any') n++;
  if (f.style !== 'any') n++;
  if (f.fewIngredients) n++;
  return n;
}
