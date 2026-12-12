import { describe, expect, it } from 'vitest';
import { searchDishes } from './search';

const names = (q: string) => searchDishes(q).map((h) => h.name);

describe('searchDishes', () => {
  it('finds dishes from part of the name, in Cook and Order', () => {
    const hits = searchDishes('dosa');
    expect(hits).toContainEqual({ kind: 'cook', id: expect.any(String), name: 'Masala Dosa', emoji: expect.any(String), to: expect.stringMatching(/^\/cook\/recipe\//) });
    expect(hits.some((h) => h.kind === 'order' && h.to.startsWith('/order?pick='))).toBe(true);
  });

  it('forgives small typos', () => {
    expect(names('biriyani')).toContain('Hyderabadi Chicken Biryani');
    expect(names('panner')).toContain('Palak Paneer');
  });

  it('finds a dish by a main ingredient, ranking name matches first', () => {
    expect(names('millet')).toContain('Thalipeeth');
    expect(names('millet')).not.toContain('Kerala Fish Curry'); // "fillet" is one letter off, but typos only count in names
    // "coconut" is in many dishes' ingredients, but a dish named for it comes first.
    const coconut = searchDishes('coconut');
    expect(coconut.length).toBeGreaterThan(1);
    expect(coconut[0]!.name.toLowerCase()).toContain('coconut');
  });

  it('needs every word to match, and finds nothing for an empty or unrelated query', () => {
    expect(names('chicken biryani')).toContain('Hyderabadi Chicken Biryani');
    expect(names('chicken biryani')).not.toContain('Vegetable Dum Biryani');
    expect(searchDishes('  ')).toEqual([]);
    expect(searchDishes('qwxz')).toEqual([]);
  });
});
