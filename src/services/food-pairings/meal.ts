import type { Diet, Recipe } from '@/types/food';
import { DIET_RANK } from '@/types/food';
import { combineIngredients, scaleRecipe, type CombinedIngredient } from '@/services/recipes/quantities';
import { totalMinutes } from '@/services/recipes/filter';

export interface MealItem {
  recipe: Recipe;
  role: 'main' | 'side';
}

export interface ScheduleStep {
  atMinute: number;
  recipeId: string | null;
  label: string;
}

export interface MealPlan {
  items: MealItem[];
  people: number;
  ingredients: CombinedIngredient[];
  /** Sum of every item's prep + cook time (if you cooked one thing after another). */
  handsOnMinutes: number;
  /** Time until everything is ready when items overlap, following `schedule`. */
  readyInMinutes: number;
  schedule: ScheduleStep[];
  advanceNotes: { recipeName: string; note: string }[];
  diet: Diet;
  glutenFree: boolean;
  dairyFree: boolean;
}

/**
 * Plan a practical cooking order so everything finishes together: the longest item starts first,
 * shorter ones start later. Assumes you can keep two things going at once.
 */
export function planSchedule(items: readonly Recipe[]): ScheduleStep[] {
  if (items.length === 0) return [];
  const sorted = [...items].sort((a, b) => totalMinutes(b) - totalMinutes(a));
  const readyAt = totalMinutes(sorted[0]!);
  const steps: ScheduleStep[] = sorted.map((r) => ({
    atMinute: readyAt - totalMinutes(r),
    recipeId: r.id,
    label: `Start ${r.name} (${r.prepMin} min prep${r.cookMin ? ` + ${r.cookMin} min cooking` : ''})`,
  }));
  if (items.length > 1) steps.push({ atMinute: readyAt, recipeId: null, label: 'Everything is ready — serve together' });
  return steps.sort((a, b) => a.atMinute - b.atMinute);
}

export function buildMeal(main: Recipe, sides: readonly Recipe[], people: number): MealPlan {
  const items: MealItem[] = [{ recipe: main, role: 'main' }, ...sides.map((recipe) => ({ recipe, role: 'side' as const }))];
  const recipes = items.map((i) => i.recipe);
  return {
    items,
    people,
    ingredients: combineIngredients(recipes.map((r) => ({ recipeName: r.name, items: scaleRecipe(r, people) }))),
    handsOnMinutes: recipes.reduce((sum, r) => sum + totalMinutes(r), 0),
    readyInMinutes: Math.max(...recipes.map(totalMinutes)),
    schedule: planSchedule(recipes),
    advanceNotes: recipes.filter((r) => r.advanceNote).map((r) => ({ recipeName: r.name, note: r.advanceNote! })),
    diet: recipes.reduce<Diet>((d, r) => (DIET_RANK[r.diet] > DIET_RANK[d] ? r.diet : d), 'vegan'),
    glutenFree: recipes.every((r) => r.glutenFree),
    dairyFree: recipes.every((r) => r.dairyFree),
  };
}
