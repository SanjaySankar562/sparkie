// Finds dishes from a rough idea: part of a name, a main ingredient or a cuisine, with small typos.
import { ingredientInfo } from '@/services/ingredients/catalog';
import { RECIPES } from '@/services/recipes/catalog';
import { cuisineInfo, type CuisineId } from '@/services/recipes/cuisines';
import { ORDER_ITEMS } from '@/services/restaurants/order-catalog';

export interface SearchHit {
  kind: 'cook' | 'order';
  id: string;
  name: string;
  emoji: string;
  /** Where to open it: the recipe, or the Order page showing that pick. */
  to: string;
}

interface Entry extends SearchHit {
  nameWords: string[];
  /** Cuisine and, for recipes, main ingredients (no spices or staples). */
  otherWords: string[];
}

const words = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // drop accents
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

const cuisineWords = (id: CuisineId) => words(cuisineInfo(id).label);

export const SEARCH_LIMIT = 30;

let index: Entry[] | null = null;
function buildIndex(): Entry[] {
  const cook = RECIPES.map((r) => ({
    kind: 'cook' as const,
    id: r.id,
    name: r.name,
    emoji: r.emoji,
    to: `/cook/recipe/${r.id}`,
    nameWords: words(r.name),
    otherWords: [
      ...cuisineWords(r.cuisine),
      ...r.ingredients.flatMap((i) => {
        const info = ingredientInfo(i.id);
        return !info || info.staple || info.aisle === 'spices' ? [] : words([info.name, ...info.aliases].join(' '));
      }),
    ],
  }));
  const order = ORDER_ITEMS.map((o) => ({
    kind: 'order' as const,
    id: o.id,
    name: o.name,
    emoji: o.emoji,
    to: `/order?pick=${o.id}`,
    nameWords: words(o.name),
    otherWords: cuisineWords(o.cuisine),
  }));
  return [...cook, ...order];
}

/** Edit distance (insert, delete, change one letter), giving up once it passes `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...row) > max) return max + 1;
    prev = row;
  }
  return prev[b.length]!;
}

/**
 * 3 for a word starting with the query word, 1 for a near miss (one typo from 4 letters, two from 8),
 * else 0. Near misses only count in dish names: in ingredients they're noise ("millet" ~ "fillet").
 */
function wordScore(query: string, word: string, allowTypos = true): number {
  if (word.startsWith(query)) return 3;
  if (!allowTypos || query.length < 4) return 0;
  const typos = query.length >= 8 ? 2 : 1;
  // Compare with the word's start too, so "biriy" still finds "biryani".
  const near = distance(query, word, typos) <= typos || distance(query, word.slice(0, query.length), typos) <= typos;
  return near ? 1 : 0;
}

/** Dishes where every word typed matches a word of the dish; matches in the name rank first. */
export function searchDishes(query: string, limit = SEARCH_LIMIT): SearchHit[] {
  const typed = words(query);
  if (!typed.length) return [];
  index ??= buildIndex();
  const scored: { hit: SearchHit; score: number }[] = [];
  for (const e of index) {
    let score = 0;
    for (const q of typed) {
      const best = Math.max(
        ...e.nameWords.map((w) => wordScore(q, w) * 2), // a name match counts double
        ...e.otherWords.map((w) => wordScore(q, w, false)),
        0,
      );
      if (best === 0) {
        score = 0;
        break;
      }
      score += best;
    }
    if (score > 0) scored.push({ hit: { kind: e.kind, id: e.id, name: e.name, emoji: e.emoji, to: e.to }, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.hit.name.localeCompare(b.hit.name))
    .slice(0, limit)
    .map((s) => s.hit);
}
