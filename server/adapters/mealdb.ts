// TheMealDB adapter: recipes by name and by id. Works with the free test key "1"; a paid key
// (MEALDB_API_KEY) is needed for a public app-store release (themealdb.com/api.php).
import type { Meal, MealSummary } from '../../src/services/meals/types.ts';
import { PublicError } from '../errors.ts';

const API = 'https://www.themealdb.com/api/json/v1';
const MAX_INGREDIENTS = 20; // strIngredient1…20
const MAX_RESULTS = 10;

export interface MealDbAdapter {
  search(query: string): Promise<MealSummary[]>;
  meal(id: string): Promise<Meal | null>;
  /** Every dish of one cuisine, by its country name (WORLD_CUISINES). */
  byCountry(country: string): Promise<MealSummary[]>;
}

type RawMeal = Record<string, unknown>;

const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

/** Only links that are safe to put in an href: their data is user-contributed. */
function link(v: unknown, host?: string): string | null {
  const s = text(v);
  if (!s) return null;
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    if (host && u.hostname !== host) return null;
    return u.toString();
  } catch {
    return null;
  }
}

function toSummary(raw: RawMeal): MealSummary | null {
  const id = text(raw.idMeal);
  const name = text(raw.strMeal);
  if (!id || !/^\d+$/.test(id) || !name) return null;
  return { id, name, category: text(raw.strCategory), area: text(raw.strArea), photo: link(raw.strMealThumb, 'www.themealdb.com') };
}

function toMeal(raw: RawMeal): Meal | null {
  const summary = toSummary(raw);
  if (!summary) return null;
  const ingredients = Array.from({ length: MAX_INGREDIENTS }, (_, i) => ({ name: text(raw[`strIngredient${i + 1}`]), measure: text(raw[`strMeasure${i + 1}`]) ?? '' }))
    .filter((x): x is { name: string; measure: string } => x.name !== null);
  const steps = (text(raw.strInstructions) ?? '')
    .split(/\r?\n+/)
    .map((s) => s.trim())
    .filter((s) => s && !/^(step\s*)?\d+[.:)]?$/i.test(s)); // bare "STEP 1" / "1." lines
  return { ...summary, ingredients, steps, youtube: link(raw.strYoutube), source: link(raw.strSource) };
}

export function createMealDb(apiKey: string, fetchImpl: typeof fetch = fetch): MealDbAdapter {
  async function meals(path: string): Promise<RawMeal[]> {
    let res: Response;
    try {
      res = await fetchImpl(`${API}/${encodeURIComponent(apiKey)}/${path}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
    } catch {
      throw new PublicError(504, 'recipes_unavailable', 'The recipe database didn’t respond. Try again.');
    }
    if (res.status === 429) throw new PublicError(429, 'recipes_busy', 'The recipe database is busy. Try again in a moment.');
    if (!res.ok) throw new PublicError(502, 'recipes_unavailable', 'The recipe database is unavailable right now.');
    const body = (await res.json().catch(() => null)) as { meals?: unknown } | null;
    // No match comes back as { meals: null }.
    return Array.isArray(body?.meals) ? (body.meals.filter((m) => m && typeof m === 'object') as RawMeal[]) : [];
  }

  return {
    async search(query) {
      const found = await meals(`search.php?s=${encodeURIComponent(query)}`);
      return found.map(toSummary).filter((m): m is MealSummary => m !== null).slice(0, MAX_RESULTS);
    },
    async meal(id) {
      const [raw] = await meals(`lookup.php?i=${encodeURIComponent(id)}`);
      return raw ? toMeal(raw) : null;
    },
    async byCountry(country) {
      const found = await meals(`filter.php?a=${encodeURIComponent(country)}`);
      return found.map(toSummary).filter((m): m is MealSummary => m !== null);
    },
  };
}
