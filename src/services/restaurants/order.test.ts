import { describe, expect, it } from 'vitest';
import { EMPTY_EXCLUSIONS } from '@/types/preferences';
import { ADD_ONS, ADD_ON_TAGS, ORDER_ITEMS, getAddOn, getOrderItem } from './order-catalog';
import { DEFAULT_ORDER_FILTERS, filterOrderItems, orderEstimate, perPersonBudget, remainingBudget, suggestAddOns, type OrderFilters } from './filter';
import { ZOMATO_DISH_SLUGS, platformLink, zomatoCity } from './platforms';

const f = (o: Partial<OrderFilters>): OrderFilters => ({ ...DEFAULT_ORDER_FILTERS, ...o });

describe('order catalog', () => {
  it('has unique ids, sane prices and known add-on tags', () => {
    const ids = [...ORDER_ITEMS, ...ADD_ONS].map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const i of [...ORDER_ITEMS, ...ADD_ONS]) {
      expect(i.price[0], i.id).toBeGreaterThan(0);
      expect(i.price[1], i.id).toBeGreaterThanOrEqual(i.price[0]);
    }
    for (const a of ADD_ONS) for (const t of Object.keys(a.goesWith)) expect(ADD_ON_TAGS as readonly string[]).toContain(t);
  });
  it('gives snack items snack types', () => {
    expect(ORDER_ITEMS.filter((i) => i.categories.includes('snacks') && i.snackTypes.length === 0).map((i) => i.id)).toEqual([]);
  });
});

describe('budget', () => {
  it('converts a total budget to per person', () => {
    expect(perPersonBudget({ budgetMin: 400, budgetMax: 1200, budgetMode: 'total', people: 4 })).toEqual({ min: 100, max: 300 });
    expect(perPersonBudget({ budgetMin: null, budgetMax: 300, budgetMode: 'per-person', people: 4 })).toEqual({ min: null, max: 300 });
  });

  it('only offers dishes whose typical low price fits the max', () => {
    const res = filterOrderItems(ORDER_ITEMS, f({ budgetMax: 150 }), EMPTY_EXCLUSIONS);
    expect(res.length).toBeGreaterThan(0);
    expect(res.every((i) => i.price[0] <= 150)).toBe(true);
    expect(res.find((i) => i.id === 'o-sushi')).toBeUndefined();
  });

  it('applies the per-person split for group totals', () => {
    const res = filterOrderItems(ORDER_ITEMS, f({ budgetMax: 600, budgetMode: 'total', people: 4 }), EMPTY_EXCLUSIONS);
    expect(res.every((i) => i.price[0] <= 150)).toBe(true);
  });

  it('keeps suggested add-ons within budget and diet', () => {
    const biryani = getOrderItem('o-chicken-biryani')!;
    const tight = suggestAddOns(biryani, f({ budgetMax: 270 }), EMPTY_EXCLUSIONS);
    expect(tight.every((s) => biryani.price[0] + s.addOn.price[0] <= 270)).toBe(true);
    const vegan = suggestAddOns(getOrderItem('o-veg-biryani')!, f({ diet: 'vegan' }), EMPTY_EXCLUSIONS);
    expect(vegan.some((s) => s.addOn.id === 'a-raita' || s.addOn.id === 'a-egg')).toBe(false);
  });

  it('ranks specific pairings above generic drinks', () => {
    const s = suggestAddOns(getOrderItem('o-chicken-biryani')!, f({}), EMPTY_EXCLUSIONS);
    expect(s[0]!.tag).toBe('biryani');
  });

  it('estimates the combined order and remaining budget', () => {
    const item = getOrderItem('o-margherita')!;
    const garlic = getAddOn('a-garlic-bread')!;
    expect(orderEstimate(item, [garlic], 2)).toEqual([(200 + 120) * 2, (350 + 220) * 2]);
    expect(remainingBudget(item, [garlic], f({ budgetMax: 500 }))).toBe(500 - 200 - 120);
    expect(remainingBudget(item, [garlic], f({}))).toBeNull();
  });
});

describe('order filters', () => {
  it('drops dishes and add-ons that mention an excluded ingredient', () => {
    const noPaneer = { ...EMPTY_EXCLUSIONS, ingredients: ['paneer'] };
    const ids = filterOrderItems(ORDER_ITEMS, DEFAULT_ORDER_FILTERS, noPaneer).map((i) => i.id);
    for (const id of ['o-paneer-butter-masala', 'o-paneer-roll', 'o-quinoa-bowl', 'o-rasmalai']) expect(ids).not.toContain(id);
    expect(ids).toContain('o-veg-biryani');
    const friedRice = ORDER_ITEMS.find((i) => i.addOnTags.includes('indo-chinese'))!;
    expect(suggestAddOns(friedRice, DEFAULT_ORDER_FILTERS, EMPTY_EXCLUSIONS, 20).map((s) => s.addOn.id)).toContain('a-chilli-paneer');
    expect(suggestAddOns(friedRice, DEFAULT_ORDER_FILTERS, noPaneer, 20).map((s) => s.addOn.id)).not.toContain('a-chilli-paneer');
  });

  it('matches excluded ingredients by plural and alias, as whole words', () => {
    const noEgg = filterOrderItems(ORDER_ITEMS, DEFAULT_ORDER_FILTERS, { ...EMPTY_EXCLUSIONS, ingredients: ['egg'] }).map((i) => i.id);
    expect(noEgg).not.toContain('o-egg-bhurji-pav');
    const biryani = getOrderItem('o-chicken-biryani')!;
    expect(suggestAddOns(biryani, DEFAULT_ORDER_FILTERS, { ...EMPTY_EXCLUSIONS, ingredients: ['egg'] }, 20).map((s) => s.addOn.id)).not.toContain('a-egg');
  });

  it('matches cuisine groups including fast food and other', () => {
    const chinese = filterOrderItems(ORDER_ITEMS, f({ cuisines: ['chinese'] }), EMPTY_EXCLUSIONS);
    expect(chinese.map((i) => i.id)).toContain('o-veg-fried-rice');
    const fast = filterOrderItems(ORDER_ITEMS, f({ cuisines: ['fast-food'] }), EMPTY_EXCLUSIONS);
    expect(fast.every((i) => i.categories.includes('fast-food'))).toBe(true);
    const other = filterOrderItems(ORDER_ITEMS, f({ cuisines: ['other'] }), EMPTY_EXCLUSIONS);
    expect(other.map((i) => i.id)).toEqual(expect.arrayContaining(['o-sushi', 'o-thai-curry']));
    expect(other.some((i) => i.cuisine === 'north-indian')).toBe(false);
  });

  it('handles snack sub-types, group and individual orders', () => {
    const bakery = filterOrderItems(ORDER_ITEMS, f({ categories: ['snacks'], snackTypes: ['bakery'] }), EMPTY_EXCLUSIONS);
    expect(bakery.length).toBeGreaterThan(0);
    expect(bakery.every((i) => i.snackTypes.includes('bakery'))).toBe(true);
    expect(filterOrderItems(ORDER_ITEMS, f({ group: 'group' }), EMPTY_EXCLUSIONS).every((i) => i.shareable)).toBe(true);
    expect(filterOrderItems(ORDER_ITEMS, f({ group: 'individual' }), EMPTY_EXCLUSIONS).some((i) => i.groupOnly)).toBe(false);
  });
});

describe('platform links', () => {
  it('recognises city names', () => {
    expect(zomatoCity('Koramangala, Bengaluru')).toBe('bangalore');
    expect(zomatoCity('Andheri West, Mumbai')).toBe('mumbai');
    expect(zomatoCity('Sector 18, Noida')).toBe('ncr');
    expect(zomatoCity('Navi Mumbai')).toBe('mumbai');
    expect(zomatoCity('Somewhere unknown')).toBeUndefined();
  });

  it('only maps Zomato slugs for real order items', () => {
    for (const id of Object.keys(ZOMATO_DISH_SLUGS)) expect(getOrderItem(id), id).toBeDefined();
  });

  it('builds Swiggy, Zomato and Maps links without precise location', () => {
    const item = getOrderItem('o-chicken-biryani')!;
    const ctx = { area: 'Adyar, Chennai', usingDeviceLocation: false };
    expect(platformLink('swiggy', item, ctx).href).toBe('https://www.swiggy.com/search?query=Chicken%20Biryani');
    expect(platformLink('zomato', item, ctx).href).toBe('https://www.zomato.com/chennai/delivery/dish-biryani');
    expect(platformLink('zomato', getOrderItem('o-tacos')!, ctx).href).toBe('https://www.zomato.com/chennai/delivery');
    expect(platformLink('zomato', item, { area: '', usingDeviceLocation: true }).href).toBe('https://www.zomato.com/');
    const maps = platformLink('google-maps', item, { area: '', usingDeviceLocation: true }).href;
    expect(maps).toContain('near%20me');
    expect(maps).not.toMatch(/\d+\.\d{3,}/);
  });
});
