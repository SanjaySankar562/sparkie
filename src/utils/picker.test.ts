import { COOK_TAGS, mealSlot, mealWeight, watchLean } from './moment';
import { describe, expect, it } from 'vitest';
import { balanceBy, MAX_SEGMENTS, buildSegments, pickWinner, segmentAtCenter, targetPosition, withWinner } from './picker';
import { randomInt } from './random';

const pool = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `item-${i}` }));

describe('randomInt', () => {
  it('stays in range', () => {
    for (let i = 0; i < 500; i++) {
      const n = randomInt(7);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(7);
    }
  });
  it('rejects invalid bounds', () => {
    expect(() => randomInt(0)).toThrow();
  });
});

describe('pickWinner', () => {
  it('returns null for an empty pool', () => {
    expect(pickWinner([], { recentIds: [], allowRepeats: false })).toBeNull();
  });

  it('only picks from the pool', () => {
    const p = pool(5);
    for (let i = 0; i < 100; i++) expect(p).toContain(pickWinner(p, { recentIds: [], allowRepeats: false }));
  });

  it('avoids recent picks unless repeats are allowed', () => {
    const p = pool(6);
    const recent = ['item-0', 'item-1', 'item-2', 'item-3', 'item-4'];
    for (let i = 0; i < 50; i++) expect(pickWinner(p, { recentIds: recent, allowRepeats: false })!.id).toBe('item-5');
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) seen.add(pickWinner(p, { recentIds: recent, allowRepeats: true })!.id);
    expect(seen.size).toBeGreaterThan(1);
  });

  it('always leaves at least one option even if everything was picked recently', () => {
    const p = pool(3);
    const res = pickWinner(p, { recentIds: p.map((x) => x.id), allowRepeats: false });
    expect(res).not.toBeNull();
  });
});

describe('wheel segments', () => {
  it('caps the number of segments and always includes the winner', () => {
    const p = pool(40);
    const segs = buildSegments(p);
    expect(segs).toHaveLength(MAX_SEGMENTS);
    const winner = p[39]!;
    const withW = withWinner(segs, winner);
    expect(withW).toHaveLength(MAX_SEGMENTS);
    expect(withW.map((s) => s.id)).toContain(winner.id);
  });

  it('shows every item when the pool is small', () => {
    expect(buildSegments(pool(4))).toHaveLength(4);
  });
});

describe('targetPosition / segmentAtCenter', () => {
  it('stops on a whole row showing the requested segment, after rolling far enough', () => {
    for (let count = 1; count <= MAX_SEGMENTS; count++) {
      for (let index = 0; index < count; index++) {
        for (const current of [0, 17, 3.4, -6.6]) {
          for (const travel of [0, 40]) {
            const pos = targetPosition(current, index, count, travel);
            expect(Number.isInteger(pos)).toBe(true);
            expect(pos).toBeGreaterThanOrEqual(current + travel);
            expect(pos).toBeLessThan(current + travel + count + 1);
            expect(segmentAtCenter(pos, count)).toBe(index);
          }
        }
      }
    }
  });

  it('rolls the other way when the drum was pushed down', () => {
    for (let count = 1; count <= MAX_SEGMENTS; count++) {
      for (let index = 0; index < count; index++) {
        for (const current of [0, 17, 3.4, -6.6]) {
          for (const travel of [0, 40]) {
            const pos = targetPosition(current, index, count, travel, -1);
            expect(Number.isInteger(pos)).toBe(true);
            expect(pos).toBeLessThanOrEqual(current - travel);
            expect(pos).toBeGreaterThan(current - travel - count - 1);
            expect(segmentAtCenter(pos, count)).toBe(index);
          }
        }
      }
    }
  });
});

describe('weighted picks', () => {
  it('makes a heavier item more likely, while the others can still win', () => {
    const pool = [{ id: 'a' }, { id: 'b' }];
    const wins = { a: 0, b: 0 };
    for (let i = 0; i < 2000; i++) wins[pickWinner(pool, { recentIds: [], allowRepeats: true, weight: (x) => (x.id === 'a' ? 3 : 1) })!.id as 'a' | 'b']++;
    // Expected 1500 : 500; the bounds are far outside normal chance.
    expect(wins.a).toBeGreaterThan(1350);
    expect(wins.b).toBeGreaterThan(350);
  });

  it('still avoids recent picks when weighting', () => {
    const pool = [{ id: 'a' }, { id: 'b' }];
    for (let i = 0; i < 50; i++) expect(pickWinner(pool, { recentIds: ['a'], allowRepeats: false, weight: (x) => (x.id === 'a' ? 100 : 1) })!.id).toBe('b');
  });
});

describe('the moment', () => {
  const at = (day: number, hour: number) => new Date(2026, 11, 6 + day, hour, 30); // 6 Dec 2026 is a Sunday

  it('names the meal for the hour', () => {
    expect([4, 5, 10, 11, 15, 16, 18, 19, 22, 23].map((h) => mealSlot(at(1, h)))).toEqual(['late', 'breakfast', 'breakfast', 'lunch', 'lunch', 'tea', 'tea', 'dinner', 'dinner', 'late']);
  });

  it('leans to series late on a weeknight and to films at the weekend', () => {
    expect(watchLean(at(2, 22))?.media).toBe('tv'); // Tuesday night
    expect(watchLean(at(0, 22))?.media).toBe('tv'); // Sunday night: work tomorrow
    expect(watchLean(at(5, 20))?.media).toBe('movie'); // Friday evening
    expect(watchLean(at(6, 14))?.media).toBe('movie'); // Saturday afternoon
    expect(watchLean(at(3, 14))).toBeNull(); // Wednesday afternoon: no lean
  });

  it('boosts items tagged for the meal', () => {
    expect(mealWeight(['breakfast', 'dinner'], COOK_TAGS.breakfast)).toBe(3);
    expect(mealWeight(['dinner'], COOK_TAGS.breakfast)).toBe(1);
  });
});

describe('balanceBy', () => {
  it('gives each group the same share', () => {
    const pool = [...Array.from({ length: 9 }, (_, i) => ({ id: `v${i}`, diet: 'veg' })), { id: 'n0', diet: 'nonveg' }];
    const weight = balanceBy(pool, (x) => x.diet);
    let nonveg = 0;
    for (let i = 0; i < 2000; i++) if (pickWinner(pool, { recentIds: [], allowRepeats: true, weight })!.diet === 'nonveg') nonveg++;
    expect(nonveg).toBeGreaterThan(850);
    expect(nonveg).toBeLessThan(1150);
  });
});
