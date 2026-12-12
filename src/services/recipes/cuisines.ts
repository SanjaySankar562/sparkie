export interface CuisineInfo {
  id: string;
  label: string;
  country: string;
  parents: readonly string[];
}

export const CUISINES = [
  { id: 'indian', label: 'Indian', country: 'India', parents: [] },
  { id: 'south-indian', label: 'South Indian', country: 'India', parents: ['indian'] },
  { id: 'tamil', label: 'Tamil', country: 'India', parents: ['south-indian'] },
  { id: 'kerala', label: 'Kerala', country: 'India', parents: ['south-indian'] },
  { id: 'andhra', label: 'Andhra', country: 'India', parents: ['south-indian'] },
  { id: 'hyderabadi', label: 'Hyderabadi', country: 'India', parents: ['south-indian'] },
  { id: 'north-indian', label: 'North Indian', country: 'India', parents: ['indian'] },
  { id: 'maharashtrian', label: 'Maharashtrian', country: 'India', parents: ['indian'] },
  { id: 'gujarati', label: 'Gujarati', country: 'India', parents: ['indian'] },
  { id: 'bengali', label: 'Bengali', country: 'India', parents: ['indian'] },
  { id: 'indo-chinese', label: 'Indo-Chinese', country: 'India', parents: ['indian', 'chinese'] },
  { id: 'international', label: 'Any international', country: 'Worldwide', parents: [] },
  { id: 'chinese', label: 'Chinese', country: 'China', parents: ['international'] },
  { id: 'italian', label: 'Italian', country: 'Italy', parents: ['international'] },
  { id: 'japanese', label: 'Japanese', country: 'Japan', parents: ['international'] },
  { id: 'korean', label: 'Korean', country: 'South Korea', parents: ['international'] },
  { id: 'thai', label: 'Thai', country: 'Thailand', parents: ['international'] },
  { id: 'mexican', label: 'Mexican', country: 'Mexico', parents: ['international'] },
  { id: 'american', label: 'American', country: 'United States', parents: ['international'] },
  { id: 'mediterranean', label: 'Mediterranean', country: 'Greece & Mediterranean', parents: ['international'] },
  { id: 'middle-eastern', label: 'Middle Eastern', country: 'Middle East', parents: ['international'] },
] as const satisfies readonly CuisineInfo[];

export type CuisineId = (typeof CUISINES)[number]['id'];

const BY_ID = new Map<string, CuisineInfo>(CUISINES.map((c) => [c.id, c]));

export function cuisineInfo(id: CuisineId): CuisineInfo {
  return BY_ID.get(id)!;
}

/** The cuisine itself plus every ancestor (e.g. tamil → south-indian → indian). */
export function cuisineLineage(id: string): Set<string> {
  const out = new Set<string>();
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop()!;
    if (out.has(cur)) continue;
    out.add(cur);
    for (const p of BY_ID.get(cur)?.parents ?? []) stack.push(p);
  }
  return out;
}

/** True when the dish's cuisine is any of `selected` or sits underneath one of them. */
export function cuisineMatches(dishCuisine: string, selected: readonly string[]): boolean {
  if (selected.length === 0) return true;
  const lineage = cuisineLineage(dishCuisine);
  return selected.some((s) => lineage.has(s));
}

export const INDIAN_CUISINES = CUISINES.filter((c) => cuisineLineage(c.id).has('indian'));
export const INTERNATIONAL_CUISINES = CUISINES.filter((c) => !cuisineLineage(c.id).has('indian'));
