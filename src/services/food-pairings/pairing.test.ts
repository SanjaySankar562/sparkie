import { describe, expect, it } from 'vitest';
import { getRecipe } from '@/services/recipes/catalog';
import { needsPairing, suggestPairings, type PairingContext } from './pairing';
import { buildMeal, planSchedule } from './meal';

const ctx: PairingContext = { diet: 'any', glutenFree: false, dairyFree: false, excludedIngredients: [], excludedDishes: [] };
const ids = (mainId: string, c: Partial<PairingContext> = {}) =>
  suggestPairings(getRecipe(mainId)!, { ...ctx, ...c }, undefined, 10).map((s) => s.recipe.id);

describe('suggestPairings', () => {
  it('suggests the traditional accompaniments', () => {
    expect(ids('chicken-biryani')).toEqual(expect.arrayContaining(['onion-raita', 'mirchi-ka-salan', 'masala-boiled-eggs']));
    expect(ids('masala-dosa')).toEqual(expect.arrayContaining(['sambar', 'coconut-chutney', 'tomato-chutney']));
    expect(ids('idli')).toContain('idli-podi');
    expect(ids('chapati')).toEqual(expect.arrayContaining(['veg-kurma', 'kadai-paneer', 'dal-tadka']));
    expect(ids('veg-fried-rice')).toEqual(expect.arrayContaining(['gobi-manchurian', 'chilli-paneer', 'veg-manchurian-gravy']));
    expect(ids('aglio-olio')).toEqual(expect.arrayContaining(['garlic-bread', 'green-salad']));
    expect(ids('chicken-burger')).toEqual(expect.arrayContaining(['french-fries', 'coleslaw']));
    expect(ids('pancakes')).toEqual(expect.arrayContaining(['fruit-and-honey', 'scrambled-eggs']));
  });

  it('supports snack pairings such as tea with tea-time snacks', () => {
    expect(ids('samosa')).toEqual(expect.arrayContaining(['masala-chai', 'mint-chutney']));
  });

  it('gives every suggestion a reason', () => {
    for (const s of suggestPairings(getRecipe('chicken-biryani')!, ctx)) expect(s.reason.length).toBeGreaterThan(10);
  });

  it('respects diet, allergens, spice tolerance and exclusions', () => {
    const vegan = ids('veg-biryani', { diet: 'vegan' });
    expect(vegan).not.toContain('onion-raita');
    expect(vegan).not.toContain('masala-boiled-eggs');
    expect(vegan).toContain('mirchi-ka-salan');
    expect(ids('veg-biryani', { diet: 'vegetarian' })).not.toContain('masala-boiled-eggs');
    expect(ids('aglio-olio', { glutenFree: true })).not.toContain('garlic-bread');
    expect(ids('masala-dosa', { maxSpice: 1 })).not.toContain('idli-podi');
    expect(ids('chicken-biryani', { excludedDishes: ['onion-raita'] })).not.toContain('onion-raita');
    expect(ids('chicken-burger', { excludedIngredients: ['cabbage'] })).not.toContain('coleslaw');
  });

  it('does not force sides onto complete dishes', () => {
    for (const id of ['curd-rice', 'bibimbap', 'pad-thai', 'greek-salad', 'pav-bhaji']) {
      expect(needsPairing(getRecipe(id)!)).toBe(false);
      expect(suggestPairings(getRecipe(id)!, ctx)).toEqual([]);
    }
  });

  it('prefers sides you already have ingredients for', () => {
    const withCurd = suggestPairings(getRecipe('chicken-biryani')!, { ...ctx, inventory: new Set(['curd', 'onion']) }, undefined, 10);
    const without = suggestPairings(getRecipe('chicken-biryani')!, ctx, undefined, 10);
    const rank = (list: typeof without) => list.findIndex((s) => s.recipe.id === 'onion-raita');
    expect(rank(withCurd)).toBeLessThanOrEqual(rank(without));
  });
});

describe('buildMeal', () => {
  it('combines a main with sides, scaling for people and merging ingredients', () => {
    const main = getRecipe('masala-dosa')!;
    const sides = [getRecipe('sambar')!, getRecipe('coconut-chutney')!];
    const meal = buildMeal(main, sides, 4);
    expect(meal.items.map((i) => i.role)).toEqual(['main', 'side', 'side']);
    expect(meal.readyInMinutes).toBe(Math.max(...[main, ...sides].map((r) => r.prepMin + r.cookMin)));
    expect(meal.handsOnMinutes).toBe([main, ...sides].reduce((s, r) => s + r.prepMin + r.cookMin, 0));
    expect(meal.advanceNotes.map((n) => n.recipeName)).toContain(main.name);
    expect(meal.diet).toBe('vegan');
    const ingredientIds = meal.ingredients.map((i) => i.id);
    expect(new Set(ingredientIds).size).toBe(ingredientIds.length);
  });

  it('reports the strictest diet of the combination', () => {
    const meal = buildMeal(getRecipe('veg-biryani')!, [getRecipe('masala-boiled-eggs')!], 2);
    expect(meal.diet).toBe('eggetarian');
  });
});

describe('planSchedule', () => {
  it('starts the longest dish first so everything finishes together', () => {
    const steps = planSchedule([getRecipe('coconut-chutney')!, getRecipe('sambar')!]);
    expect(steps[0]!.recipeId).toBe('sambar');
    expect(steps[0]!.atMinute).toBe(0);
    const chutney = steps.find((s) => s.recipeId === 'coconut-chutney')!;
    const sambar = getRecipe('sambar')!;
    const c = getRecipe('coconut-chutney')!;
    expect(chutney.atMinute).toBe(sambar.prepMin + sambar.cookMin - (c.prepMin + c.cookMin));
    expect(steps.at(-1)!.recipeId).toBeNull();
  });

  it('is a single step for a single dish', () => {
    expect(planSchedule([getRecipe('idli')!])).toHaveLength(1);
  });
});
