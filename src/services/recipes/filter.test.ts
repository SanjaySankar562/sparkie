import { describe, expect, it } from 'vitest';
import { EMPTY_EXCLUSIONS } from '@/types/preferences';
import { PICKABLE_RECIPES, RECIPES, getRecipe } from './catalog';
import { DEFAULT_COOK_FILTERS, FEW_INGREDIENTS_MAX, coreIngredientIds, dietMatches, filterRecipes, type CookFilters } from './filter';

const run = (f: Partial<CookFilters>, ex = EMPTY_EXCLUSIONS) => filterRecipes(RECIPES, { ...DEFAULT_COOK_FILTERS, ...f }, ex);

describe('dietMatches', () => {
  it('treats preferences as "at most" except non-veg, which asks for meat', () => {
    expect(dietMatches('vegan', 'vegetarian')).toBe(true);
    expect(dietMatches('eggetarian', 'vegetarian')).toBe(false);
    expect(dietMatches('vegetarian', 'eggetarian')).toBe(true);
    expect(dietMatches('vegetarian', 'nonveg')).toBe(false);
    expect(dietMatches('nonveg', 'nonveg')).toBe(true);
    expect(dietMatches('nonveg', 'any')).toBe(true);
  });
});

describe('filterRecipes', () => {
  it('never puts side dishes on the wheel', () => {
    expect(run({}).some((r) => r.kind === 'side')).toBe(false);
    expect(run({}).length).toBe(PICKABLE_RECIPES.length);
  });

  it('narrows the snacks category by snack type', () => {
    const fried = run({ categories: ['snacks'], snackTypes: ['fried'] });
    expect(fried.length).toBeGreaterThan(0);
    expect(fried.every((r) => r.snackTypes.includes('fried'))).toBe(true);
  });

  it('keeps other categories when snacks are combined with them', () => {
    const res = run({ categories: ['snacks', 'desserts'], snackTypes: ['fried'] });
    expect(res.some((r) => r.categories.includes('desserts') && !r.categories.includes('snacks'))).toBe(true);
    expect(res.filter((r) => r.categories.includes('snacks') && !r.categories.includes('desserts')).every((r) => r.snackTypes.includes('fried'))).toBe(true);
  });

  it('matches regional cuisines under their parents', () => {
    const southIndian = run({ cuisines: ['south-indian'] });
    expect(southIndian.map((r) => r.id)).toEqual(expect.arrayContaining(['ven-pongal', 'appam', 'pesarattu', 'masala-dosa']));
    expect(run({ cuisines: ['tamil'] }).every((r) => ['tamil'].includes(r.cuisine))).toBe(true);
    expect(run({ cuisines: ['indian'] }).some((r) => r.cuisine === 'italian')).toBe(false);
  });

  it('applies diet, gluten and dairy filters', () => {
    expect(run({ diet: 'vegan' }).every((r) => r.diet === 'vegan')).toBe(true);
    expect(run({ diet: 'nonveg' }).every((r) => r.diet === 'nonveg')).toBe(true);
    expect(run({ glutenFree: true, dairyFree: true }).every((r) => r.glutenFree && r.dairyFree)).toBe(true);
  });

  it('drops dishes that need missing equipment', () => {
    const res = run({ missingEquipment: ['oven'] });
    expect(res.some((r) => r.equipment.includes('oven'))).toBe(false);
    expect(res.find((r) => r.id === 'margherita-pizza')).toBeUndefined();
  });

  it('applies time, spice, style and few-ingredient filters', () => {
    expect(run({ maxMinutes: 20 }).every((r) => r.prepMin + r.cookMin <= 20)).toBe(true);
    expect(run({ spice: 'mild' }).every((r) => r.spice <= 1)).toBe(true);
    expect(run({ spice: 'spicy' }).every((r) => r.spice >= 2)).toBe(true);
    expect(run({ style: 'healthy' }).every((r) => r.healthy)).toBe(true);
    expect(run({ fewIngredients: true }).every((r) => coreIngredientIds(r).length <= FEW_INGREDIENTS_MAX)).toBe(true);
  });

  it('honours exclusions of dishes, ingredients and cuisines', () => {
    const ex = { ...EMPTY_EXCLUSIONS, dishes: ['idli'], ingredients: ['paneer'], cuisines: ['italian'] };
    const res = run({}, ex);
    expect(res.find((r) => r.id === 'idli')).toBeUndefined();
    expect(res.some((r) => r.ingredients.some((i) => i.id === 'paneer' && !i.optional))).toBe(false);
    expect(res.some((r) => r.cuisine === 'italian')).toBe(false);
  });

  it('returns nothing (not an error) when filters exclude everything', () => {
    expect(run({ categories: ['desserts'], diet: 'nonveg' })).toEqual([]);
  });

  it('counts staples out of the core ingredient list', () => {
    const core = coreIngredientIds(getRecipe('idli')!);
    expect(core).not.toContain('salt');
    expect(core).not.toContain('oil');
  });
});

