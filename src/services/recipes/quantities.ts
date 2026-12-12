import type { Recipe, Unit } from '@/types/food';
import { ingredientInfo, type Aisle } from '@/services/ingredients/catalog';

export interface Amount {
  qty: number;
  unit?: Unit;
}

export interface ScaledIngredient {
  id: string;
  name: string;
  amount?: Amount;
  optional: boolean;
}

export interface CombinedIngredient {
  id: string;
  name: string;
  aisle: Aisle;
  amounts: Amount[];
  /** Listed without a quantity (e.g. "salt") — use to taste. */
  toTaste: boolean;
  optional: boolean;
  staple: boolean;
  usedIn: string[];
}

const VOLUME_ML: Partial<Record<Unit, number>> = { ml: 1, tsp: 5, tbsp: 15, cup: 240 };

export function ingredientName(id: string): string {
  return ingredientInfo(id)?.name ?? id.replace(/^custom:/, '');
}

export function scaleRecipe(recipe: Recipe, people: number): ScaledIngredient[] {
  const factor = people / recipe.servings;
  return recipe.ingredients.map((ing) => ({
    id: ing.id,
    name: ingredientName(ing.id),
    optional: ing.optional ?? false,
    amount: ing.qty === undefined ? undefined : { qty: ing.qty * factor, unit: ing.unit },
  }));
}

/**
 * Add amounts together. Same units are summed; volumes (ml/tsp/tbsp/cup) and masses are
 * converted to a common unit; count-like units (pc, clove, sprig…) are kept separate.
 */
export function mergeAmounts(...lists: Amount[][]): Amount[] {
  let grams = 0;
  let ml = 0;
  const volumeUnits = new Set<Unit>();
  const counts = new Map<string, number>();
  for (const a of lists.flat()) {
    if (a.unit === 'g') grams += a.qty;
    else if (a.unit && VOLUME_ML[a.unit] !== undefined) {
      ml += a.qty * VOLUME_ML[a.unit]!;
      volumeUnits.add(a.unit);
    } else counts.set(a.unit ?? '', (counts.get(a.unit ?? '') ?? 0) + a.qty);
  }
  const out: Amount[] = [];
  if (grams > 0) out.push({ qty: grams, unit: 'g' });
  if (ml > 0) {
    if (volumeUnits.size === 1) {
      const unit = [...volumeUnits][0]!;
      out.push({ qty: ml / VOLUME_ML[unit]!, unit });
    } else out.push(bestVolume(ml));
  }
  for (const [unit, qty] of counts) out.push(unit ? { qty, unit: unit as Unit } : { qty });
  return out;
}

function bestVolume(ml: number): Amount {
  if (ml >= 60) return { qty: ml / 240, unit: 'cup' };
  if (ml >= 15) return { qty: ml / 15, unit: 'tbsp' };
  return { qty: ml / 5, unit: 'tsp' };
}

export function combineIngredients(groups: { recipeName: string; items: ScaledIngredient[] }[]): CombinedIngredient[] {
  const map = new Map<string, CombinedIngredient>();
  for (const { recipeName, items } of groups) {
    for (const item of items) {
      const info = ingredientInfo(item.id);
      let entry = map.get(item.id);
      if (!entry) {
        entry = {
          id: item.id,
          name: item.name,
          aisle: info?.aisle ?? 'pantry',
          amounts: [],
          toTaste: false,
          optional: true,
          staple: info?.staple ?? false,
          usedIn: [],
        };
        map.set(item.id, entry);
      }
      if (item.amount) entry.amounts = mergeAmounts(entry.amounts, [item.amount]);
      else entry.toTaste = true;
      entry.optional = entry.optional && item.optional;
      if (!entry.usedIn.includes(recipeName)) entry.usedIn.push(recipeName);
    }
  }
  return [...map.values()];
}

// ───────────── formatting ─────────────

const FRACTIONS: Record<number, string> = { 0.25: '¼', 0.5: '½', 0.75: '¾' };

function roundTo(n: number, step: number): number {
  return Math.round(n / step) * step;
}

/** 1.5 → "1½", 0.25 → "¼" (expects a value already rounded to quarters). */
export function formatQuarter(n: number): string {
  const whole = Math.floor(n + 1e-9);
  const frac = roundTo(n - whole, 0.25);
  if (frac >= 1) return String(whole + 1);
  const fracStr = FRACTIONS[frac] ?? '';
  if (whole === 0) return fracStr || '0';
  return `${whole}${fracStr}`;
}

const UNIT_LABEL: Record<Unit, [singular: string, plural: string]> = {
  g: ['g', 'g'],
  ml: ['ml', 'ml'],
  tsp: ['tsp', 'tsp'],
  tbsp: ['tbsp', 'tbsp'],
  cup: ['cup', 'cups'],
  pc: ['', ''],
  clove: ['clove', 'cloves'],
  pinch: ['pinch', 'pinches'],
  sprig: ['sprig', 'sprigs'],
  slice: ['slice', 'slices'],
  inch: ['inch', 'inches'],
  bunch: ['bunch', 'bunches'],
};

export function formatAmount(a: Amount): string {
  const { qty, unit } = a;
  if (unit === 'g') {
    if (qty >= 1000) return `${+(qty / 1000).toFixed(2)} kg`;
    return `${qty >= 20 ? roundTo(qty, 5) : Math.max(1, Math.round(qty))} g`;
  }
  if (unit === 'ml') {
    if (qty >= 1000) return `${+(qty / 1000).toFixed(2)} l`;
    return `${qty >= 20 ? roundTo(qty, 10) : Math.max(1, Math.round(qty))} ml`;
  }
  if (unit === 'pinch') {
    const n = Math.max(1, Math.round(qty));
    return `${n} ${UNIT_LABEL.pinch[n === 1 ? 0 : 1]}`;
  }
  const rounded = Math.max(0.25, roundTo(qty, 0.25));
  const num = formatQuarter(rounded);
  if (!unit) return num;
  const [one, many] = UNIT_LABEL[unit];
  const label = rounded > 1 ? many : one;
  return label ? `${num} ${label}` : num;
}

export function formatAmounts(amounts: Amount[], toTaste = false): string {
  const parts = amounts.map(formatAmount);
  if (toTaste) parts.push(parts.length ? '+ to taste' : 'to taste');
  return parts.join(parts.length > 1 && !toTaste ? ' + ' : ' ');
}
