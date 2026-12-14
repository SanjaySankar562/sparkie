import { describe, expect, it } from 'vitest';
import { lastTerm, suggestMatches } from './SuggestInput';

describe('suggestion matching', () => {
  it('matches the word after the last comma, starts-with first', () => {
    expect(lastTerm('paneer, Tom')).toBe('tom');
    expect(suggestMatches(['Green peas', 'Peanuts', 'Paneer'], 'pea')).toEqual(['Peanuts', 'Green peas']);
    expect(suggestMatches(['Paneer'], '')).toEqual([]);
    expect(suggestMatches(Array.from({ length: 20 }, (_, i) => `Item ${i}`), 'item')).toHaveLength(8);
  });
});
