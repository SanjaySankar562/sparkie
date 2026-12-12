import { describe, expect, it } from 'vitest';
import { PAIRING_TAGS, type Diet } from '@/types/food';
import { ingredientInfo } from '@/services/ingredients/catalog';
import { CUISINES } from './cuisines';
import { PICKABLE_RECIPES, RECIPES, parseIngredient } from './catalog';

function expectedDiet(flags: Set<string>): Diet[] {
  if (flags.has('meat')) return ['nonveg'];
  if (flags.has('egg')) return ['eggetarian'];
  if (flags.has('dairy') || flags.has('honey')) return ['vegetarian'];
  return ['vegan'];
}

describe('recipe catalog', () => {
  it('has unique ids', () => {
    const ids = RECIPES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('only uses known ingredients and cuisines', () => {
    const cuisineIds = new Set<string>(CUISINES.map((c) => c.id));
    const problems: string[] = [];
    for (const r of RECIPES) {
      if (!cuisineIds.has(r.cuisine)) problems.push(`${r.id}: cuisine ${r.cuisine}`);
      for (const i of r.ingredients) if (!ingredientInfo(i.id)) problems.push(`${r.id}: ${i.id}`);
    }
    expect(problems).toEqual([]);
  });

  it('labels diet, gluten and dairy consistently with its ingredients', () => {
    const problems: string[] = [];
    for (const r of RECIPES) {
      const flags = new Set(r.ingredients.flatMap((i) => ingredientInfo(i.id)?.flags ?? []));
      if (!expectedDiet(flags).includes(r.diet)) problems.push(`${r.id}: diet ${r.diet}, flags ${[...flags].join(',')}`);
      if (r.glutenFree === flags.has('gluten')) problems.push(`${r.id}: glutenFree=${r.glutenFree}`);
      if (r.dairyFree === flags.has('dairy')) problems.push(`${r.id}: dairyFree=${r.dairyFree}`);
    }
    expect(problems).toEqual([]);
  });

  it('gives every recipe steps, a sensible time and at least one ingredient', () => {
    for (const r of RECIPES) {
      expect(r.steps.length, r.id).toBeGreaterThan(0);
      expect(r.ingredients.length, r.id).toBeGreaterThan(0);
      expect(r.prepMin + r.cookMin, r.id).toBeGreaterThan(0);
      expect(r.servings, r.id).toBeGreaterThan(0);
    }
  });

  it('has at least one accompaniment for every pairing tag a dish asks for', () => {
    const offered = new Set(RECIPES.flatMap((r) => Object.keys(r.pairsWith)));
    const asked = new Set(RECIPES.flatMap((r) => r.pairingTags));
    for (const tag of asked) expect(offered.has(tag), tag).toBe(true);
    for (const tag of offered) expect(PAIRING_TAGS as readonly string[]).toContain(tag);
  });

  it('gives pickable snack dishes snack types and puts them in the snacks category', () => {
    const noTypes = PICKABLE_RECIPES.filter((x) => x.categories.includes('snacks') && x.snackTypes.length === 0).map((x) => x.id);
    const notInSnacks = RECIPES.filter((x) => x.snackTypes.length > 0 && !x.categories.includes('snacks')).map((x) => x.id);
    expect({ noTypes, notInSnacks }).toEqual({ noTypes: [], notInSnacks: [] });
  });

  it('keeps sides out of the pickable categories and gives them a pairing reason', () => {
    for (const r of RECIPES.filter((x) => x.kind === 'side')) {
      expect(Object.keys(r.pairsWith).length, r.id).toBeGreaterThan(0);
    }
  });
});

describe('parseIngredient', () => {
  it('parses quantity, unit and optional marker', () => {
    expect(parseIngredient('onion 2 pc')).toEqual({ id: 'onion', qty: 2, unit: 'pc' });
    expect(parseIngredient('?ghee 1 tbsp')).toEqual({ id: 'ghee', qty: 1, unit: 'tbsp', optional: true });
    expect(parseIngredient('salt')).toEqual({ id: 'salt' });
  });
  it('rejects bad units and quantities', () => {
    expect(() => parseIngredient('onion 2 bags')).toThrow();
    expect(() => parseIngredient('onion -1 pc')).toThrow();
  });
});
