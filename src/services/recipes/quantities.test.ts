import { describe, expect, it } from 'vitest';
import { getRecipe } from './catalog';
import { combineIngredients, formatAmount, formatAmounts, mergeAmounts, scaleRecipe } from './quantities';

describe('scaleRecipe', () => {
  it('scales quantities by people / servings and keeps unquantified items', () => {
    const idli = getRecipe('idli')!;
    const base = scaleRecipe(idli, idli.servings);
    const doubled = scaleRecipe(idli, idli.servings * 2);
    const rice = (list: typeof base) => list.find((i) => i.id === 'idli-rice')!.amount!.qty;
    expect(rice(doubled)).toBeCloseTo(rice(base) * 2);
    expect(doubled.find((i) => i.id === 'salt')!.amount).toBeUndefined();
  });
});

describe('mergeAmounts', () => {
  it('adds grams and converts mixed volume units', () => {
    expect(mergeAmounts([{ qty: 100, unit: 'g' }], [{ qty: 50, unit: 'g' }])).toEqual([{ qty: 150, unit: 'g' }]);
    expect(mergeAmounts([{ qty: 1, unit: 'tbsp' }], [{ qty: 3, unit: 'tsp' }])).toEqual([{ qty: 2, unit: 'tbsp' }]);
    expect(mergeAmounts([{ qty: 1, unit: 'cup' }], [{ qty: 2, unit: 'tbsp' }])).toEqual([{ qty: 270 / 240, unit: 'cup' }]);
  });
  it('keeps the original unit when only one volume unit is involved', () => {
    expect(mergeAmounts([{ qty: 1, unit: 'tsp' }], [{ qty: 0.5, unit: 'tsp' }])).toEqual([{ qty: 1.5, unit: 'tsp' }]);
  });
  it('keeps counts separate from weights', () => {
    expect(mergeAmounts([{ qty: 2, unit: 'pc' }], [{ qty: 100, unit: 'g' }], [{ qty: 1, unit: 'pc' }])).toEqual([
      { qty: 100, unit: 'g' },
      { qty: 3, unit: 'pc' },
    ]);
  });
});

describe('formatAmount', () => {
  it('formats fractions, plurals and metric conversions', () => {
    expect(formatAmount({ qty: 1.5, unit: 'cup' })).toBe('1½ cups');
    expect(formatAmount({ qty: 0.25, unit: 'tsp' })).toBe('¼ tsp');
    expect(formatAmount({ qty: 1, unit: 'cup' })).toBe('1 cup');
    expect(formatAmount({ qty: 1250, unit: 'g' })).toBe('1.25 kg');
    expect(formatAmount({ qty: 123, unit: 'g' })).toBe('125 g');
    expect(formatAmount({ qty: 2, unit: 'pc' })).toBe('2');
    expect(formatAmount({ qty: 3, unit: 'clove' })).toBe('3 cloves');
    expect(formatAmount({ qty: 0.1, unit: 'tsp' })).toBe('¼ tsp');
  });
  it('says "to taste" for unquantified ingredients', () => {
    expect(formatAmounts([], true)).toBe('to taste');
    expect(formatAmounts([{ qty: 1, unit: 'tsp' }], true)).toBe('1 tsp + to taste');
  });
});

describe('combineIngredients', () => {
  it('merges the same ingredient across dishes and lists where it is used', () => {
    const biryani = getRecipe('chicken-biryani')!;
    const raita = getRecipe('onion-raita')!;
    const combined = combineIngredients([
      { recipeName: biryani.name, items: scaleRecipe(biryani, 4) },
      { recipeName: raita.name, items: scaleRecipe(raita, 4) },
    ]);
    const onion = combined.find((i) => i.id === 'onion')!;
    expect(onion.usedIn).toEqual([biryani.name, raita.name]);
    const ids = combined.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
