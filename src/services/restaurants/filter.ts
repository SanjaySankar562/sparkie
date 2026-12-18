import type { DietPreference } from '@/types/food';
import type { Exclusions } from '@/types/preferences';
import { cuisineLineage, cuisineMatches } from '@/services/recipes/cuisines';
import { dietAllows, dietMatches } from '@/services/recipes/filter';
import { ingredientNames, normalizeName } from '@/services/ingredients/catalog';
import { ADD_ONS, type AddOn, type AddOnTag, type OrderCategory, type OrderItem, type OrderSnackType, type PriceRange } from './order-catalog';

export const ORDER_CUISINE_FILTERS = [
  { id: 'indian', label: 'Indian' },
  { id: 'south-indian', label: 'South Indian' },
  { id: 'north-indian', label: 'North Indian' },
  { id: 'chinese', label: 'Chinese' },
  { id: 'italian', label: 'Italian' },
  { id: 'mexican', label: 'Mexican' },
  { id: 'fast-food', label: 'Fast food' },
  { id: 'other', label: 'Other cuisines' },
] as const;
export type OrderCuisineFilter = (typeof ORDER_CUISINE_FILTERS)[number]['id'];

export interface OrderFilters {
  categories: OrderCategory[];
  snackTypes: OrderSnackType[];
  cuisines: OrderCuisineFilter[];
  diet: DietPreference;
  /** Most to spend per person, in ₹. */
  budgetMax: number | null;
  people: number;
  style: 'any' | 'healthy' | 'indulgent';
  spice: 'any' | 'mild' | 'spicy';
  quickPrep: boolean;
}

export const DEFAULT_ORDER_FILTERS: OrderFilters = {
  categories: [],
  snackTypes: [],
  cuisines: [],
  diet: 'any',
  budgetMax: null,
  people: 1,
  style: 'any',
  spice: 'any',
  quickPrep: false,
};

/** Fields older saves may hold: the budget minimum, the whole-order budget, meal size, sweet or savoury, and group (dropped 2026-12-18). */
interface DroppedOrderFilters {
  budgetMin?: unknown;
  budgetMode?: 'per-person' | 'total';
  size?: unknown;
  taste?: unknown;
  group?: unknown;
}

/** Saved Order filters with gaps filled in and dropped settings cleared. A whole-order budget becomes its share per person. */
export function orderFiltersFrom(saved: Partial<OrderFilters> = {}): OrderFilters {
  const { budgetMin: _min, budgetMode, size: _size, taste: _taste, group: _group, ...f } = { ...DEFAULT_ORDER_FILTERS, ...saved } as OrderFilters & DroppedOrderFilters;
  const budgetMax = budgetMode === 'total' && f.budgetMax !== null ? Math.round(f.budgetMax / Math.max(1, f.people)) : f.budgetMax;
  return { ...f, budgetMax };
}

const NAMED_FAMILIES = ['indian', 'chinese', 'italian', 'mexican'];

function orderCuisineMatches(item: OrderItem, selected: readonly OrderCuisineFilter[]): boolean {
  if (selected.length === 0) return true;
  return selected.some((c) => {
    if (c === 'fast-food') return item.categories.includes('fast-food');
    if (c === 'other') {
      const lineage = cuisineLineage(item.cuisine);
      return !item.categories.includes('fast-food') && !NAMED_FAMILIES.some((f) => lineage.has(f));
    }
    return cuisineMatches(item.cuisine, [c]);
  });
}

/** An item fits if its typical cheapest price is within the max. */
export function fitsBudget(price: PriceRange, max: number | null): boolean {
  return max === null || price[0] <= max;
}

/** Order items have no ingredient list, so an excluded ingredient is matched by name ("paneer" in "Paneer Kathi Roll"). */
function mentionsExcludedIngredient(text: string, excludedIngredients: readonly string[]): boolean {
  if (excludedIngredients.length === 0) return false;
  const words = ` ${normalizeName(text)} `;
  return excludedIngredients.some((id) => ingredientNames(id).some((name) => words.includes(` ${name} `)));
}

export function orderItemMatches(item: OrderItem, f: OrderFilters, ex: Exclusions): boolean {
  if (f.categories.length) {
    const ok = f.categories.some((cat) => {
      if (!item.categories.includes(cat)) return false;
      if (cat === 'snacks' && f.snackTypes.length) return item.snackTypes.some((t) => f.snackTypes.includes(t));
      return true;
    });
    if (!ok) return false;
  } else if (f.snackTypes.length && !item.snackTypes.some((t) => f.snackTypes.includes(t))) return false;
  if (!orderCuisineMatches(item, f.cuisines)) return false;
  if (!dietMatches(item.diet, f.diet)) return false;
  if (!fitsBudget(item.price, f.budgetMax)) return false;
  if (f.style === 'healthy' && !item.healthy) return false;
  if (f.style === 'indulgent' && item.healthy) return false;
  if (f.spice === 'mild' && item.spice > 1) return false;
  if (f.spice === 'spicy' && item.spice < 2) return false;
  if (f.quickPrep && !item.quickPrep) return false;
  if (ex.dishes.includes(item.id)) return false;
  if (mentionsExcludedIngredient(`${item.name} ${item.description}`, ex.ingredients)) return false;
  if (ex.cuisines.length) {
    const lineage = cuisineLineage(item.cuisine);
    if (ex.cuisines.some((c) => lineage.has(c))) return false;
  }
  return true;
}

export function filterOrderItems(items: readonly OrderItem[], f: OrderFilters, ex: Exclusions): OrderItem[] {
  return items.filter((i) => orderItemMatches(i, f, ex));
}

export interface AddOnSuggestion {
  addOn: AddOn;
  tag: AddOnTag;
  reason: string;
}

/**
 * Add-ons that go with `item`, respect the diet preference and exclusions and — on their own —
 * still keep the order within the per-person budget. Specific pairings rank above the generic "meal" ones.
 */
export function suggestAddOns(item: OrderItem, f: OrderFilters, ex: Exclusions, limit = 4): AddOnSuggestion[] {
  const remaining = f.budgetMax === null ? Infinity : f.budgetMax - item.price[0];
  const out: (AddOnSuggestion & { rank: number })[] = [];
  for (const addOn of ADD_ONS) {
    const tagIndex = item.addOnTags.findIndex((t) => addOn.goesWith[t]);
    if (tagIndex === -1) continue;
    if (!dietAllows(addOn.diet, f.diet)) continue;
    if (addOn.price[0] > remaining) continue;
    if (ex.dishes.includes(addOn.id) || mentionsExcludedIngredient(addOn.name, ex.ingredients)) continue;
    const tag = item.addOnTags[tagIndex]!;
    out.push({ addOn, tag, reason: addOn.goesWith[tag]!, rank: tag === 'meal' ? 1 : 0 });
  }
  return out
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map(({ rank: _rank, ...s }) => s);
}

/** Per-person ₹ left after the main and chosen add-ons (by their typical low price). null = no max set. */
export function remainingBudget(item: OrderItem, addOns: readonly AddOn[], f: OrderFilters): number | null {
  if (f.budgetMax === null) return null;
  return f.budgetMax - item.price[0] - addOns.reduce((s, a) => s + a.price[0], 0);
}

/** Estimated total for the whole order (everyone), as a ₹ range. */
export function orderEstimate(item: OrderItem, addOns: readonly AddOn[], people: number): [number, number] {
  const low = item.price[0] + addOns.reduce((s, a) => s + a.price[0], 0);
  const high = item.price[1] + addOns.reduce((s, a) => s + a.price[1], 0);
  return [low * people, high * people];
}

export function countActiveOrderFilters(f: OrderFilters): number {
  let n = f.categories.length + f.snackTypes.length + f.cuisines.length;
  if (f.diet !== 'any') n++;
  if (f.budgetMax !== null) n++;
  if (f.style !== 'any') n++;
  if (f.spice !== 'any') n++;
  if (f.quickPrep) n++;
  return n;
}
