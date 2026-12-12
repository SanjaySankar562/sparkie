import { describe, expect, it } from 'vitest';
import { mergeUserData, reconcile } from './merge';
import { HISTORY_LIMIT, mergeWithInitial, type UserData } from './store';

const data = (updatedAt: number, patch: Partial<UserData> = {}): UserData => mergeWithInitial({ ...patch, updatedAt });
const favs = (d: UserData) => d.favorites.recipes;

describe('reconcile', () => {
  it('keeps both devices’ additions when both changed since the last sync', () => {
    // Phone synced at 100, then the laptop added favourites (200) and the phone spun once (300).
    const laptop = data(200, { favorites: { recipes: ['masala-dosa', 'poha'], orders: [] } });
    const phone = data(300, { history: [{ kind: 'cook', refId: 'upma', title: 'Upma', at: 300 }] });
    const next = reconcile(phone, laptop, 100);
    expect(favs(next)).toEqual(['masala-dosa', 'poha']);
    expect(next.history.map((h) => h.refId)).toEqual(['upma']);
    expect(next.updatedAt).toBeGreaterThan(300);
  });

  it('takes the cloud copy as is when only another device changed, so its removals stick', () => {
    const phone = data(100, { favorites: { recipes: ['poha'], orders: [] } });
    const cloud = data(200, { favorites: { recipes: [], orders: [] } });
    expect(reconcile(phone, cloud, 100)).toBe(cloud);
  });

  it('keeps this device’s copy when only it changed, so its removals stick', () => {
    const phone = data(150, { favorites: { recipes: [], orders: [] } });
    const cloud = data(100, { favorites: { recipes: ['poha'], orders: [] } });
    expect(reconcile(phone, cloud, 100)).toBe(phone);
  });

  it('on first sign-in, keeps guest data from this device and the account', () => {
    const guest = data(500, { favorites: { recipes: ['idli'], orders: [] }, settings: { ...data(0).settings, theme: 'dark' } });
    const account = data(400, { favorites: { recipes: ['poha'], orders: [] }, pantry: ['onion'] });
    const next = reconcile(guest, account, null);
    expect(favs(next).sort()).toEqual(['idli', 'poha']);
    expect(next.pantry).toEqual(['onion']);
    expect(next.settings.theme).toBe('dark'); // settings from the newer copy
  });

  it('takes the account as is on a device that was never used', () => {
    const account = data(400, { favorites: { recipes: ['poha'], orders: [] } });
    expect(reconcile(data(0), account, null)).toBe(account);
  });

  it('uploads this device’s copy when the account has none yet', () => {
    const local = data(10);
    expect(reconcile(local, null, null)).toBe(local);
  });
});

describe('mergeUserData', () => {
  it('merges lists by id without duplicates and caps history', () => {
    const item = (id: string) => ({ id, name: id, amount: '1', checked: false });
    const many = (from: number, n: number) => Array.from({ length: n }, (_, i) => ({ kind: 'watch' as const, refId: `t${from + i}`, title: 't', at: from + i }));
    const a = data(10, { shopping: [item('x'), item('y')], history: many(0, HISTORY_LIMIT) });
    const b = data(20, { shopping: [item('y'), item('z')], history: many(1000, 10), exclusions: { dishes: ['upma'], ingredients: [], cuisines: [], genres: ['horror'] } });
    const m = mergeUserData(a, b, 5);
    expect(m.shopping.map((i) => i.id)).toEqual(['y', 'z', 'x']);
    expect(m.history).toHaveLength(HISTORY_LIMIT);
    expect(m.history[0]!.at).toBe(1009);
    expect(m.exclusions).toMatchObject({ dishes: ['upma'], genres: ['horror'] });
    expect(m.updatedAt).toBe(21);
  });
});
