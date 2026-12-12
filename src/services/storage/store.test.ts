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
    expect(mergeWithInitial(old as unknown as Partial<UserData>).restaurants).toEqual([{ id: 'ChIJ1', dish: 'Saved restaurant', addedAt: 5 }]);
  });
});
