// Deciding what to keep when this device's data meets the cloud copy. Pure functions, so the
// rules can be tested without Supabase.
import { HISTORY_LIMIT, type UserData } from './store';

const strings = (newer: string[], older: string[]) => [...new Set([...newer, ...older])];

function unionBy<T>(newer: T[], older: T[], key: (t: T) => string): T[] {
  const seen = new Set(newer.map(key));
  return [...newer, ...older.filter((t) => !seen.has(key(t)))];
}

/**
 * Combine two copies that both changed: every list keeps the items of both, settings and
 * filters come from the newer copy. An item removed on only one side comes back — better
 * than losing what the other device added.
 */
export function mergeUserData(a: UserData, b: UserData, now = Date.now()): UserData {
  const [newer, older] = a.updatedAt >= b.updatedAt ? [a, b] : [b, a];
  return {
    ...newer,
    favorites: { recipes: strings(newer.favorites.recipes, older.favorites.recipes), orders: strings(newer.favorites.orders, older.favorites.orders) },
    pantry: strings(newer.pantry, older.pantry),
    shopping: unionBy(newer.shopping, older.shopping, (i) => i.id),
    watchlist: unionBy(newer.watchlist, older.watchlist, (w) => w.title.id),
    restaurants: unionBy(newer.restaurants, older.restaurants, (r) => r.id),
    history: unionBy(newer.history, older.history, (h) => `${h.kind}|${h.refId}|${h.at}`)
      .sort((x, y) => y.at - x.at)
      .slice(0, HISTORY_LIMIT),
    exclusions: {
      dishes: strings(newer.exclusions.dishes, older.exclusions.dishes),
      ingredients: strings(newer.exclusions.ingredients, older.exclusions.ingredients),
      cuisines: strings(newer.exclusions.cuisines, older.exclusions.cuisines),
      genres: strings(newer.exclusions.genres, older.exclusions.genres),
    },
    // A new stamp, so every other device sees the merged copy as a change.
    updatedAt: Math.max(now, a.updatedAt + 1, b.updatedAt + 1),
  };
}

/**
 * The copy to keep. `lastSynced` is the stamp both sides had at this device's last sync
 * (null if it never synced): whichever side still has that stamp hasn't changed since.
 */
export function reconcile(local: UserData, remote: UserData | null, lastSynced: number | null): UserData {
  if (!remote) return local;
  const remoteChanged = remote.updatedAt !== lastSynced;
  const localChanged = local.updatedAt !== lastSynced && local.updatedAt !== 0;
  if (!remoteChanged) return local; // only this device changed: its copy wins, removals included
  if (!localChanged) return remote; // only the cloud changed: take it as is
  return mergeUserData(local, remote);
}
