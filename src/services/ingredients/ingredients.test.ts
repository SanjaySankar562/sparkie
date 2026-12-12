import { describe, expect, it } from 'vitest';
import { RECIPES } from '@/services/recipes/catalog';
import { INGREDIENTS, matchIngredient, normalizeName } from './catalog';
import { rankByInventory } from './inventory';

describe('ingredient names', () => {
  it('has unique ids and unambiguous aliases', () => {
    const ids = INGREDIENTS.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    const owners = new Map<string, string>();
    const clashes: string[] = [];
    for (const i of INGREDIENTS) {
      for (const n of [i.name, ...i.aliases].map(normalizeName)) {
        const prev = owners.get(n);
        if (prev && prev !== i.id) clashes.push(`${n}: ${prev} / ${i.id}`);
        owners.set(n, i.id);
      }
    }
    expect(clashes).toEqual([]);
  });

  it('matches names, aliases, plurals and descriptive phrases', () => {
    expect(matchIngredient('Tomatoes')).toBe('tomato');
    expect(matchIngredient('aloo')).toBe('potato');
    expect(matchIngredient('red onions')).toBe('onion');
    expect(matchIngredient('fresh coriander')).toBe('coriander-leaves');
    expect(matchIngredient('a bunch of spring onions')).toBe('spring-onion');
    expect(matchIngredient('olives')).toBe(matchIngredient('olive'));
    expect(matchIngredient('unobtainium')).toBeUndefined();
  });

  it('never matches part of a different food’s name', () => {
    for (const other of ['almond milk', 'soy milk', 'sweet potato', 'egg noodles', 'chicken stock', 'cream cheese', 'peanut butter', 'potato chips', 'corn flakes']) {
      expect(matchIngredient(other), other).toBeUndefined();
    }
    expect(matchIngredient('coconut milk')).toBe('coconut-milk');
    expect(matchIngredient('green capsicum')).toBe(matchIngredient('capsicum'));
  });
});

describe('rankByInventory', () => {
  it('ranks dishes by how many of their ingredients you have and lists what is missing', () => {
    const ranked = rankByInventory(RECIPES, new Set(['potato', 'onion', 'tomato', 'green-chilli']));
    expect(ranked.length).toBeGreaterThan(0);
    for (let i = 1; i < ranked.length; i++) expect(ranked[i - 1]!.have.length).toBeGreaterThanOrEqual(ranked[i]!.have.length);
    for (const m of ranked) {
      expect(m.have.length).toBeGreaterThan(0);
      expect(m.missing.some((id) => m.have.includes(id))).toBe(false);
    }
  });

  it('returns nothing for an empty inventory', () => {
    expect(rankByInventory(RECIPES, new Set())).toEqual([]);
  });
});
