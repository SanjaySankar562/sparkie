import { describe, expect, it } from 'vitest';
import { useStore } from './store';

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
});
