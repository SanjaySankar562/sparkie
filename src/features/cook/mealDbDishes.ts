import { useEffect, useState } from 'react';
import { api, ApiError } from '@/services/api/client';
import { WORLD_CUISINES, type MealSummary, type WorldCuisine } from '@/services/meals/types';
import { CUISINES } from '@/services/recipes/cuisines';
import { countActiveCookFilters, type CookFilters } from '@/services/recipes/filter';

// TheMealDB dishes on the Cook wheel, next to Sparkie's own. They're fetched live and never copied
// into the catalog; tapping one opens its credited recipe page.

export const MEALDB_EMOJI = '🌍';
/** Wheel and history id of a TheMealDB dish, so it can't clash with a Sparkie recipe id. */
export const mealItemId = (id: string) => `mealdb-${id}`;
export const mealIdOf = (itemId: string) => (itemId.startsWith('mealdb-') ? itemId.slice('mealdb-'.length) : null);

/**
 * The TheMealDB cuisines to add for these filters: the cuisines picked by the same name (Italian,
 * Thai…), and only when no filter but cuisine and kind of food (breakfast, snacks…) is on, because
 * TheMealDB dishes carry no diet, allergens or time to check. The kind of food is left unchecked, so
 * the time of day's pre-pick doesn't hide them.
 */
export function mealDbCuisinesFor(f: CookFilters): WorldCuisine[] {
  if (f.cuisines.length === 0 || countActiveCookFilters(f) !== f.cuisines.length + f.categories.length) return [];
  const labels = new Set<string>(f.cuisines.map((id) => CUISINES.find((c) => c.id === id)?.label ?? ''));
  return WORLD_CUISINES.filter((w) => labels.has(w.label));
}

export interface MealDbDish extends MealSummary {
  /** The cuisine it was found under, e.g. "Italian". */
  cuisine: string;
}

export type MealDbState = { status: 'idle' | 'loading' } | { status: 'done'; dishes: MealDbDish[] } | { status: 'error'; message: string };

// One fetch per cuisine for the session: these lists change rarely.
const cache = new Map<string, Promise<MealDbDish[]>>();

function dishesOf(cuisine: WorldCuisine): Promise<MealDbDish[]> {
  let p = cache.get(cuisine.country);
  if (!p) {
    p = api<{ results: MealSummary[] }>(`/api/meals/area/${encodeURIComponent(cuisine.country)}`).then((r) => r.results.map((m) => ({ ...m, cuisine: cuisine.label })));
    p.catch(() => cache.delete(cuisine.country)); // so a later try can succeed
    cache.set(cuisine.country, p);
  }
  return p;
}

export function useMealDbDishes(cuisines: readonly WorldCuisine[]): MealDbState {
  const key = cuisines.map((c) => c.country).join('|');
  const [state, setState] = useState<MealDbState>({ status: 'idle' });

  useEffect(() => {
    if (!key) {
      setState({ status: 'idle' });
      return;
    }
    let live = true;
    setState({ status: 'loading' });
    Promise.all(WORLD_CUISINES.filter((c) => key.split('|').includes(c.country)).map(dishesOf))
      .then((lists) => {
        if (live) setState({ status: 'done', dishes: lists.flat() });
      })
      .catch((e: unknown) => {
        if (live) setState({ status: 'error', message: e instanceof ApiError ? e.message : 'Couldn’t add dishes from TheMealDB.' });
      });
    return () => {
      live = false;
    };
  }, [key]);

  return state;
}
