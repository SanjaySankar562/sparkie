import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Exclusions } from '@/types/preferences';
import { EMPTY_EXCLUSIONS } from '@/types/preferences';
import { DEFAULT_COOK_FILTERS, type CookFilters } from '@/services/recipes/filter';
import { DEFAULT_ORDER_FILTERS, type OrderFilters } from '@/services/restaurants/filter';
import { DEFAULT_WATCH_FILTERS, type WatchFilters } from '@/services/streaming/discover';
import type { PlatformId } from '@/services/restaurants/platforms';
import type { WatchTitle } from '@/services/streaming/types';
import { regionConfig } from '@/services/streaming/regions';

export const STORAGE_KEY = 'pickforme:v1';
export const HISTORY_LIMIT = 150;

export type Theme = 'system' | 'light' | 'dark';
export type HistoryKind = 'cook' | 'order' | 'watch';

export interface HistoryEntry {
  kind: HistoryKind;
  refId: string;
  title: string;
  emoji?: string;
  at: number;
}

export interface ShoppingItem {
  id: string;
  name: string;
  /** Formatted quantity, e.g. "2 cups". */
  amount: string;
  ingredientId?: string;
  from?: string;
  checked: boolean;
}

export interface WatchlistItem {
  title: WatchTitle;
  addedAt: number;
  /** When the title's TMDB data was last fetched; missing means addedAt. */
  fetchedAt?: number;
  watched: boolean;
}

/** Google's terms let apps keep a place's id but not its name or address, so that's all we store. */
export interface FavoriteRestaurant {
  /** Google's place id. */
  id: string;
  /** The dish it was found for: our own words, shown in place of the restaurant's name. Empty for older saves. */
  dish: string;
  addedAt: number;
}

export interface Settings {
  theme: Theme;
  /** Streaming country (ISO 3166-1). */
  region: string;
  /** Only stored when rememberArea is on. Never precise coordinates. */
  deliveryArea: string;
  rememberArea: boolean;
  allowRepeats: boolean;
  orderPlatforms: PlatformId[];
  /** Spin and win sound effects. */
  sound: boolean;
  /** Lean picks towards what suits the time of day and day of the week. */
  timeAware: boolean;
}

export interface WatchPrefs extends WatchFilters {
  /** Our platform ids (see streaming/regions). Empty = all platforms of the region. */
  platforms: string[];
}

/** Everything that is saved (and synced, when signed in). */
export interface UserData {
  settings: Settings;
  favorites: { recipes: string[]; orders: string[] };
  pantry: string[];
  shopping: ShoppingItem[];
  watchlist: WatchlistItem[];
  restaurants: FavoriteRestaurant[];
  history: HistoryEntry[];
  exclusions: Exclusions;
  cookFilters: CookFilters;
  orderFilters: OrderFilters;
  watchFilters: WatchPrefs;
  defaults: { cook: CookFilters; order: OrderFilters; watch: WatchPrefs };
  updatedAt: number;
}

export const DEFAULT_WATCH_PREFS: WatchPrefs = { ...DEFAULT_WATCH_FILTERS, platforms: [] };

export const INITIAL_DATA: UserData = {
  settings: {
    theme: 'system',
    region: 'IN',
    deliveryArea: '',
    rememberArea: false,
    allowRepeats: false,
    orderPlatforms: ['swiggy', 'zomato', 'google-maps'],
    sound: true,
    timeAware: true,
  },
  favorites: { recipes: [], orders: [] },
  pantry: [],
  shopping: [],
  watchlist: [],
  restaurants: [],
  history: [],
  exclusions: EMPTY_EXCLUSIONS,
  cookFilters: DEFAULT_COOK_FILTERS,
  orderFilters: DEFAULT_ORDER_FILTERS,
  watchFilters: DEFAULT_WATCH_PREFS,
  defaults: { cook: DEFAULT_COOK_FILTERS, order: DEFAULT_ORDER_FILTERS, watch: DEFAULT_WATCH_PREFS },
  updatedAt: 0,
};

type ExclusionKind = keyof Exclusions;

interface Actions {
  setSettings: (patch: Partial<Settings>) => void;
  toggleFavoriteRecipe: (id: string) => void;
  toggleFavoriteOrder: (id: string) => void;
  setPantry: (ids: string[]) => void;
  addToPantry: (ids: string[]) => void;
  removeFromPantry: (id: string) => void;
  addShopping: (items: Omit<ShoppingItem, 'id' | 'checked'>[]) => number;
  toggleShopping: (id: string) => void;
  removeShopping: (id: string) => void;
  clearShopping: (onlyChecked: boolean) => void;
  toggleWatchlist: (title: WatchTitle) => void;
  setWatched: (id: string, watched: boolean) => void;
  /** Swap in fresh (or stripped) data for a saved title, keeping its place and watched mark. */
  setWatchTitle: (title: WatchTitle, fetchedAt: number) => void;
  toggleRestaurant: (r: Omit<FavoriteRestaurant, 'addedAt'>) => void;
  addHistory: (e: Omit<HistoryEntry, 'at'>) => void;
  clearHistory: () => void;
  addExclusion: (kind: ExclusionKind, value: string) => void;
  removeExclusion: (kind: ExclusionKind, value: string) => void;
  setCookFilters: (patch: Partial<CookFilters>) => void;
  setOrderFilters: (patch: Partial<OrderFilters>) => void;
  setWatchFilters: (patch: Partial<WatchPrefs>) => void;
  resetFilters: (which: 'cook' | 'order' | 'watch') => void;
  saveDefaults: (which: 'cook' | 'order' | 'watch') => void;
  setDefaults: (patch: Partial<UserData['defaults']>) => void;
  /** Replace all data (used by cloud sync). */
  replaceData: (data: UserData) => void;
  resetAll: () => void;
}

export type StoreState = UserData & Actions;

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
const newId = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export const useStore = create<StoreState>()(
  persist(
    (set, get) => {
      /** Every change stamps updatedAt so sync can pick the newest copy. */
      const update = (fn: (s: StoreState) => Partial<UserData>) => set((s) => ({ ...fn(s), updatedAt: Date.now() }));
      return {
        ...INITIAL_DATA,
        setSettings: (patch) =>
          update((s) => {
            const settings = { ...s.settings, ...patch };
            if (!settings.rememberArea) settings.deliveryArea = '';
            if (patch.region === undefined) return { settings };
            // Drop streaming services the new country doesn't have, or the Watch wheel finds nothing.
            const ids = new Set(regionConfig(settings.region).platforms.map((p) => p.id));
            const keep = (w: WatchPrefs) => ({ ...w, platforms: w.platforms.filter((p) => ids.has(p)) });
            return { settings, watchFilters: keep(s.watchFilters), defaults: { ...s.defaults, watch: keep(s.defaults.watch) } };
          }),
        toggleFavoriteRecipe: (id) => update((s) => ({ favorites: { ...s.favorites, recipes: toggle(s.favorites.recipes, id) } })),
        toggleFavoriteOrder: (id) => update((s) => ({ favorites: { ...s.favorites, orders: toggle(s.favorites.orders, id) } })),
        setPantry: (ids) => update(() => ({ pantry: [...new Set(ids)] })),
        addToPantry: (ids) => update((s) => ({ pantry: [...new Set([...s.pantry, ...ids])] })),
        removeFromPantry: (id) => update((s) => ({ pantry: s.pantry.filter((x) => x !== id) })),
        addShopping: (items) => {
          const existing = new Set(get().shopping.filter((i) => !i.checked).map((i) => `${i.name}|${i.amount}|${i.from ?? ''}`));
          const fresh = items.filter((i) => !existing.has(`${i.name}|${i.amount}|${i.from ?? ''}`));
          update((s) => ({ shopping: [...s.shopping, ...fresh.map((i) => ({ ...i, id: newId(), checked: false }))] }));
          return fresh.length;
        },
        toggleShopping: (id) => update((s) => ({ shopping: s.shopping.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)) })),
        removeShopping: (id) => update((s) => ({ shopping: s.shopping.filter((i) => i.id !== id) })),
        clearShopping: (onlyChecked) => update((s) => ({ shopping: onlyChecked ? s.shopping.filter((i) => !i.checked) : [] })),
        toggleWatchlist: (title) =>
          update((s) => ({
            watchlist: s.watchlist.some((w) => w.title.id === title.id)
              ? s.watchlist.filter((w) => w.title.id !== title.id)
              : [{ title, addedAt: Date.now(), watched: false }, ...s.watchlist],
          })),
        setWatched: (id, watched) => update((s) => ({ watchlist: s.watchlist.map((w) => (w.title.id === id ? { ...w, watched } : w)) })),
        setWatchTitle: (title, fetchedAt) =>
          update((s) => ({ watchlist: s.watchlist.map((w) => (w.title.id === title.id ? { ...w, title, fetchedAt } : w)) })),
        toggleRestaurant: (r) =>
          update((s) => ({
            restaurants: s.restaurants.some((x) => x.id === r.id)
              ? s.restaurants.filter((x) => x.id !== r.id)
              : [{ ...r, addedAt: Date.now() }, ...s.restaurants],
          })),
        addHistory: (e) => update((s) => ({ history: [{ ...e, at: Date.now() }, ...s.history].slice(0, HISTORY_LIMIT) })),
        clearHistory: () => update(() => ({ history: [] })),
        addExclusion: (kind, value) =>
          update((s) => ({ exclusions: { ...s.exclusions, [kind]: [...new Set([...s.exclusions[kind], value])] } })),
        removeExclusion: (kind, value) =>
          update((s) => ({ exclusions: { ...s.exclusions, [kind]: s.exclusions[kind].filter((v) => v !== value) } })),
        setCookFilters: (patch) => update((s) => ({ cookFilters: { ...s.cookFilters, ...patch } })),
        setOrderFilters: (patch) => update((s) => ({ orderFilters: { ...s.orderFilters, ...patch } })),
        setWatchFilters: (patch) => update((s) => ({ watchFilters: { ...s.watchFilters, ...patch } })),
        resetFilters: (which) =>
          update((s) =>
            which === 'cook'
              ? { cookFilters: { ...s.defaults.cook, people: s.cookFilters.people } }
              : which === 'order'
                ? { orderFilters: { ...s.defaults.order, people: s.orderFilters.people } }
                : { watchFilters: s.defaults.watch },
          ),
        saveDefaults: (which) =>
          update((s) => ({
            defaults: {
              ...s.defaults,
              ...(which === 'cook' ? { cook: s.cookFilters } : which === 'order' ? { order: s.orderFilters } : { watch: s.watchFilters }),
            },
          })),
        setDefaults: (patch) => update((s) => ({ defaults: { ...s.defaults, ...patch } })),
        replaceData: (data) => set(() => ({ ...pickData(mergeWithInitial(data)) })),
        // Stamp 0 means "never changed", so the next sign-in takes the cloud copy as it is.
        resetAll: () => set(() => ({ ...INITIAL_DATA, updatedAt: 0 })),
      };
    },
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => pickData(s),
      merge: (persisted, current) => ({ ...current, ...mergeWithInitial(persisted as Partial<UserData> | undefined) }),
    },
  ),
);

const DATA_KEYS = Object.keys(INITIAL_DATA) as (keyof UserData)[];

export function pickData(s: UserData): UserData {
  const out = {} as Record<keyof UserData, unknown>;
  for (const k of DATA_KEYS) out[k] = s[k];
  return out as UserData;
}

/** Fill gaps in saved data (older versions, partial sync payloads) with defaults. */
export function mergeWithInitial(saved: Partial<UserData> | undefined): UserData {
  const s = saved ?? {};
  return {
    ...INITIAL_DATA,
    ...s,
    settings: { ...INITIAL_DATA.settings, ...s.settings },
    favorites: { ...INITIAL_DATA.favorites, ...s.favorites },
    // Older saves also held Google's name and address: drop them on load (the cloud copy loses them at its next sync of a change).
    restaurants: (s.restaurants ?? []).map(({ id, dish, addedAt }) => ({ id, dish: dish ?? '', addedAt })),
    exclusions: { ...INITIAL_DATA.exclusions, ...s.exclusions },
    cookFilters: { ...DEFAULT_COOK_FILTERS, ...s.cookFilters },
    orderFilters: { ...DEFAULT_ORDER_FILTERS, ...s.orderFilters },
    watchFilters: { ...DEFAULT_WATCH_PREFS, ...s.watchFilters },
    defaults: {
      cook: { ...DEFAULT_COOK_FILTERS, ...s.defaults?.cook },
      order: { ...DEFAULT_ORDER_FILTERS, ...s.defaults?.order },
      watch: { ...DEFAULT_WATCH_PREFS, ...s.defaults?.watch },
    },
  };
}

export function recentIds(history: readonly HistoryEntry[], kind: HistoryKind): string[] {
  return history.filter((h) => h.kind === kind).map((h) => h.refId);
}
