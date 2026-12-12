import type { DietPreference, PairingTag, Recipe } from '@/types/food';
import { RECIPES } from '@/services/recipes/catalog';
import { cuisineLineage } from '@/services/recipes/cuisines';
import { coreIngredientIds, dietAllows } from '@/services/recipes/filter';

export interface PairingContext {
  diet: DietPreference;
  glutenFree: boolean;
  dairyFree: boolean;
  /** Drop sides hotter than this (0–3). */
  maxSpice?: number;
  excludedIngredients: readonly string[];
  excludedDishes: readonly string[];
  inventory?: ReadonlySet<string>;
}

export interface SideSuggestion {
  recipe: Recipe;
  tag: PairingTag;
  reason: string;
  score: number;
}

/** Whether a dish is usually eaten with accompaniments. Complete meals return false. */
export function needsPairing(main: Recipe): boolean {
  return main.pairingTags.length > 0;
}

/**
 * Recommend accompaniments for `main`, respecting diet, allergens, spice tolerance and exclusions.
 * Ranked by how many pairing tags match, shared cuisine family, and how many ingredients you have.
 */
export function suggestPairings(main: Recipe, ctx: PairingContext, pool: readonly Recipe[] = RECIPES, limit = 4): SideSuggestion[] {
  if (!needsPairing(main)) return [];
  const mainLineage = cuisineLineage(main.cuisine);
  const out: SideSuggestion[] = [];
  for (const side of pool) {
    if (side.id === main.id) continue;
    const tags = main.pairingTags.filter((t) => side.pairsWith[t]);
    if (tags.length === 0) continue;
    if (!dietAllows(side.diet, ctx.diet)) continue;
    if (ctx.glutenFree && !side.glutenFree) continue;
    if (ctx.dairyFree && !side.dairyFree) continue;
    if (ctx.maxSpice !== undefined && side.spice > ctx.maxSpice) continue;
    if (ctx.excludedDishes.includes(side.id)) continue;
    if (side.ingredients.some((i) => !i.optional && ctx.excludedIngredients.includes(i.id))) continue;

    let score = tags.length;
    const sideLineage = cuisineLineage(side.cuisine);
    if ([...sideLineage].some((c) => c !== 'international' && mainLineage.has(c))) score += 0.5;
    if (ctx.inventory?.size) {
      const core = coreIngredientIds(side);
      const have = core.filter((id) => ctx.inventory!.has(id)).length;
      score += core.length ? (have / core.length) * 0.5 : 0;
    }
    const tag = tags[0]!;
    out.push({ recipe: side, tag, reason: side.pairsWith[tag]!, score });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}
