import { describe, expect, it } from 'vitest';
import { mergeWithInitial, useStore, type UserData } from './store';

describe('store', () => {
  it('drops streaming services the new country lacks when the country changes', () => {
    const s = useStore.getState();
    s.setSettings({ region: 'IN' });
    s.setWatchFilters({ platforms: ['netflix', 'jiohotstar'] });
    s.setDefaults({ watch: { ...useStore.getState().watchFilters } });
    useStore.getState().setSettings({ region: 'US' });
    expect(useStore.getState().watchFilters.platforms).toEqual(['netflix']);
    expect(useStore.getState().defaults.watch.platforms).toEqual(['netflix']);
  });

  it('keeps only the place id and dish of saved restaurants, dropping Google\'s name and address from older saves', () => {
    const old = { restaurants: [{ id: 'ChIJ1', name: 'Dosa Corner', address: '1 MG Road', mapsUrl: 'https://maps.google.com/?cid=1', addedAt: 5 }] };
    expect(mergeWithInitial(old as unknown as Partial<UserData>).restaurants).toEqual([{ id: 'ChIJ1', dish: '', addedAt: 5 }]);
  });

  it('clears filter choices the panels no longer offer, so none narrows the wheel unseen', () => {
    const old = {
      cookFilters: { categories: ['dinner', 'light'], snackTypes: ['fried', 'tea-time'], occasions: ['party'], spice: 'mild' },
      orderFilters: { budgetMin: 100, budgetMax: 1200, budgetMode: 'total', people: 4, size: 'light', taste: 'sweet', group: 'group', spice: 'spicy' },
      defaults: { cook: { occasions: ['brunch'] }, order: { budgetMax: 300, budgetMode: 'per-person' } },
    };
    const s = mergeWithInitial(old as unknown as Partial<UserData>);
    expect(s.cookFilters).toMatchObject({ categories: ['dinner'], snackTypes: ['fried'], spice: 'mild' });
    expect(s.cookFilters).not.toHaveProperty('occasions');
    expect(s.defaults.cook).not.toHaveProperty('occasions');
    // A whole-order budget of ₹1,200 for 4 becomes ₹300 each.
    expect(s.orderFilters).toMatchObject({ budgetMax: 300, people: 4, spice: 'spicy' });
    for (const gone of ['budgetMin', 'budgetMode', 'size', 'taste', 'group']) expect(s.orderFilters).not.toHaveProperty(gone);
    expect(s.defaults.order.budgetMax).toBe(300);
  });
});
