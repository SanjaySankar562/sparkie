import type { Recipe } from '@/types/food';
import { coreIngredientIds } from '@/services/recipes/filter';

export interface InventoryMatch {
  recipe: Recipe;
  have: string[];
  missing: string[];
}

/**
 * Rank recipes by how many of their core (non-staple, non-optional) ingredients the user has.
 * Recipes using none of the available ingredients are left out.
 */
export function rankByInventory(recipes: readonly Recipe[], inventory: ReadonlySet<string>): InventoryMatch[] {
  const matches: InventoryMatch[] = [];
  for (const recipe of recipes) {
    const core = coreIngredientIds(recipe);
    const have = core.filter((id) => inventory.has(id));
    if (have.length === 0) continue;
    matches.push({ recipe, have, missing: core.filter((id) => !inventory.has(id)) });
  }
  return matches.sort(
    (a, b) => b.have.length - a.have.length || a.missing.length - b.missing.length || a.recipe.name.localeCompare(b.recipe.name),
  );
}
