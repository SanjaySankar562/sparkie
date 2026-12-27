import { beforeEach, describe, expect, it } from 'vitest';
import { useStore } from '@/services/storage/store';
import { applyTimePicks, timePick } from './timePicks';

const at = (h: number) => new Date(2026, 11, 27, h, 0);

describe('timePick', () => {
  it('picks the time’s kinds of food, and Undo goes back to the earlier choice', () => {
    expect(timePick(['snacks'], ['dinner'], [], true)).toEqual({ categories: ['snacks'], undoTo: ['dinner'] });
  });
  it('already picked on an earlier visit: Undo goes back to any kind of food', () => {
    expect(timePick(['snacks'], ['snacks'], [], true)).toEqual({ categories: ['snacks'], undoTo: [] });
  });
  it('leaves them alone when the setting is off or a default is saved', () => {
    expect(timePick(['snacks'], [], [], false)).toBeNull();
    expect(timePick(['snacks'], [], ['dinner'], true)).toBeNull();
  });
});

describe('applyTimePicks', () => {
  beforeEach(() => useStore.getState().resetAll());

  it('at 4 pm picks snacks on Cook and snacks with street food on Order, keeping other filters', () => {
    useStore.getState().setCookFilters({ diet: 'vegetarian', categories: ['dinner'] });
    applyTimePicks(at(16));
    const s = useStore.getState();
    expect(s.cookFilters.categories).toEqual(['snacks']);
    expect(s.cookFilters.diet).toBe('vegetarian');
    expect(s.orderFilters.categories).toEqual(['snacks', 'street-food']);
  });

  it('late at night picks snacks and desserts on Cook and late-night food on Order', () => {
    applyTimePicks(at(1));
    const s = useStore.getState();
    expect(s.cookFilters.categories).toEqual(['snacks', 'desserts']);
    expect(s.orderFilters.categories).toEqual(['late-night']);
  });

  it('keeps a saved default kind of food', () => {
    useStore.getState().setDefaults({ cook: { ...useStore.getState().defaults.cook, categories: ['desserts'] } });
    useStore.getState().setCookFilters({ categories: ['desserts'] });
    applyTimePicks(at(8));
    expect(useStore.getState().cookFilters.categories).toEqual(['desserts']);
    expect(useStore.getState().orderFilters.categories).toEqual(['breakfast']);
  });

  it('does nothing while "Suit picks to the time" is off', () => {
    useStore.getState().setSettings({ timeAware: false });
    applyTimePicks(at(13));
    expect(useStore.getState().cookFilters.categories).toEqual([]);
  });
});
