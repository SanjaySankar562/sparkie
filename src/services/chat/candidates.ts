import { ingredientInfo } from '@/services/ingredients/catalog';
import { PICKABLE_RECIPES } from '@/services/recipes/catalog';
import { cuisineInfo } from '@/services/recipes/cuisines';
import { DEFAULT_COOK_FILTERS, filterRecipes, totalMinutes } from '@/services/recipes/filter';
import { ORDER_ITEMS } from '@/services/restaurants/order-catalog';
import { DEFAULT_ORDER_FILTERS, filterOrderItems } from '@/services/restaurants/filter';
import type { WatchTitle } from '@/services/streaming/types';
import type { Recipe } from '@/types/food';
import { languageName } from '@/utils/format';
import type { Exclusions } from '@/types/preferences';
import { CHAT_LIMITS, type ChatCandidate, type ChatKind } from './types';

/** Adds the dish's main ingredients (no spices or staples), as many as fit, so "millets" or "paneer" can find it. */
function withIngredients(info: string, recipe: Recipe): string {
  let out = info;
  for (const ing of recipe.ingredients) {
    const item = ingredientInfo(ing.id);
    if (ing.optional || !item || item.staple || item.aisle === 'spices') continue;
    const next = `${out}${out === info ? '; with ' : ', '}${item.name.toLowerCase()}`;
    if (next.length > CHAT_LIMITS.info) break;
    out = next;
  }
  return out;
}

let watchPool: readonly WatchTitle[] = [];

/** The Watch page shares its wheel's titles here, so the chat picks only what streams on the person's services. */
export function setWatchPool(titles: readonly WatchTitle[]): void {
  watchPool = titles;
}

/** Title ids hold colons ("tmdb:movie:5"); the server takes only [a-z0-9-] ids. */
export function watchCandidateId(title: WatchTitle): string {
  return title.id.toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 60);
}

export function watchPoolTitle(candidateId: string): WatchTitle | undefined {
  return watchPool.find((t) => watchCandidateId(t) === candidateId);
}

function watchInfo(t: WatchTitle): string {
  const tags = [t.media === 'tv' ? 'series' : 'movie', t.year, t.genres.join('/'), languageName(t.language), t.rating ? `TMDB ${t.rating.value}` : ''];
  const info = tags.filter(Boolean).join(', ');
  const full = (t.overview ? `${info}; ${t.overview}` : info).replace(/\s+/g, ' ').trim();
  if (full.length <= CHAT_LIMITS.info) return full;
  // Ends at a whole word, so the chat's pick cards don't show "…Paper Compa".
  const cut = full.slice(0, CHAT_LIMITS.info - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;.]+$/, '')}…`;
}

/**
 * Every Sparkie dish the person hasn't ruled out, as the chat helper's choices. Filters are left
 * out on purpose (the chat is where they say what they want); exclusions are hard "never"s.
 */
export function chatCandidates(exclusions: Exclusions, kinds: readonly ChatKind[]): ChatCandidate[] {
  const out: ChatCandidate[] = [];
  if (kinds.includes('cook')) {
    for (const r of filterRecipes(PICKABLE_RECIPES, DEFAULT_COOK_FILTERS, exclusions)) {
      const tags = [r.diet, cuisineInfo(r.cuisine).label, `${totalMinutes(r)} min`, r.categories.join('/'), r.spice >= 2 ? 'spicy' : '', r.healthy ? 'healthy' : ''];
      out.push({ kind: 'cook', id: r.id, name: r.name, info: withIngredients(tags.filter(Boolean).join(', '), r) });
    }
  }
  if (kinds.includes('order')) {
    for (const o of filterOrderItems(ORDER_ITEMS, DEFAULT_ORDER_FILTERS, exclusions)) {
      const tags = [o.diet, cuisineInfo(o.cuisine).label, `about ₹${o.price[0]}–${o.price[1]} a person`, o.categories.join('/')];
      out.push({ kind: 'order', id: o.id, name: o.name, info: tags.join(', ') });
    }
  }
  if (kinds.includes('watch')) {
    // The pool already leaves out excluded genres.
    for (const t of watchPool.slice(0, CHAT_LIMITS.candidates)) out.push({ kind: 'watch', id: watchCandidateId(t), name: t.title.slice(0, CHAT_LIMITS.name), info: watchInfo(t) });
  }
  return out;
}
