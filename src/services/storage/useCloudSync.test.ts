import { afterEach, describe, expect, it, vi } from 'vitest';
import { mergeWithInitial } from './store';

// A fake cloud: what pullState returns is "the account's copy in Supabase".
vi.mock('./cloud', () => ({ cloudConfigured: true, getSupabase: vi.fn(), pullState: vi.fn(), pushState: vi.fn(async () => {}) }));
const { pullState, pushState } = await import('./cloud');
const { forgetSyncStamps, start, stopCloudSync, useAuth } = await import('./useCloudSync');
const { useStore } = await import('./store');

const cloudCopy = (updatedAt: number, recipes: string[]) => mergeWithInitial({ updatedAt, favorites: { recipes, orders: [] } });
const favs = () => useStore.getState().favorites.recipes;
// Start syncing and wait until the first sync has finished.
async function syncAs(userId: string) {
  start(userId);
  await vi.waitFor(() => expect(useAuth.getState().lastSyncedAt).toBeDefined());
}

afterEach(async () => {
  await stopCloudSync();
  localStorage.clear();
  useAuth.setState({ lastSyncedAt: undefined });
  vi.mocked(pushState).mockClear();
});

describe('cloud sync', () => {
  it('after "Reset everything", signing in again downloads the cloud copy instead of erasing it', async () => {
    // A synced at 100 on this device, then reset the device while signed out.
    localStorage.setItem('pickforme:synced:A', '100');
    localStorage.setItem('pickforme:owner', 'A');
    vi.mocked(pullState).mockResolvedValue(cloudCopy(100, ['poha']));
    useStore.getState().resetAll();
    forgetSyncStamps();

    await syncAs('A');
    expect(favs()).toEqual(['poha']);
    expect(pushState).not.toHaveBeenCalled();
  });

  it('does not mix the previous account’s data into a different account', async () => {
    localStorage.setItem('pickforme:owner', 'A');
    useStore.getState().toggleFavoriteRecipe('idli'); // A's favourite, still on the device
    vi.mocked(pullState).mockResolvedValue(cloudCopy(200, ['poha']));

    await syncAs('B');
    expect(favs()).toEqual(['poha']);
    expect(pushState).not.toHaveBeenCalled();
    expect(localStorage.getItem('pickforme:owner')).toBe('B');
  });

  it('after deleting the account, a new sign-up keeps the data on this device', async () => {
    useStore.getState().resetAll();
    localStorage.setItem('pickforme:owner', 'A');
    useStore.getState().toggleFavoriteRecipe('idli');
    forgetSyncStamps(); // what "Delete my account" does
    vi.mocked(pullState).mockResolvedValue(null);

    await syncAs('B'); // same person, new account id
    expect(favs()).toEqual(['idli']);
    expect(vi.mocked(pushState).mock.calls[0]![1].favorites.recipes).toEqual(['idli']);
  });

  it('starts a new account empty instead of uploading the previous account’s data', async () => {
    localStorage.setItem('pickforme:owner', 'A');
    useStore.getState().toggleFavoriteRecipe('idli');
    vi.mocked(pullState).mockResolvedValue(null);

    await syncAs('B');
    expect(favs()).toEqual([]);
    expect(vi.mocked(pushState).mock.calls[0]![1].favorites.recipes).toEqual([]);
  });

  it('stopping waits for an upload in flight, so it cannot bring back a cloud copy deleted next', async () => {
    useStore.getState().resetAll();
    vi.mocked(pullState).mockResolvedValue(null);
    let finishUpload!: () => void;
    vi.mocked(pushState).mockImplementationOnce(() => new Promise<void>((resolve) => (finishUpload = resolve)));
    start('A');
    await vi.waitFor(() => expect(pushState).toHaveBeenCalled());

    let stopped = false;
    const stopping = stopCloudSync().then(() => (stopped = true));
    await new Promise((r) => setTimeout(r, 10));
    expect(stopped).toBe(false); // the upload is still running: deleting now would race it

    finishUpload();
    await stopping;
    expect(stopped).toBe(true);
  });
});
