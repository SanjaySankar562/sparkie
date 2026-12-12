import { randomInt, sample, shuffle } from './random';

export interface Identified {
  id: string;
}

export interface PickOptions<T = unknown> {
  /** Most recent first. */
  recentIds: readonly string[];
  allowRepeats: boolean;
  /** How many recent picks to avoid (capped so at least one option always remains). */
  avoidCount?: number;
  /** Relative chance of each item (default 1, fractions to 0.01): 3 makes it three times as likely. */
  weight?: (item: T) => number;
}

/** Choose the winner from the full eligible pool — independent of what the wheel happens to show. */
export function pickWinner<T extends Identified>(pool: readonly T[], { recentIds, allowRepeats, avoidCount = 5, weight }: PickOptions<T>): T | null {
  if (pool.length === 0) return null;
  if (allowRepeats || pool.length === 1) return weighted(pool, weight);
  const avoid = new Set(recentIds.slice(0, Math.min(avoidCount, pool.length - 1)));
  const fresh = pool.filter((p) => !avoid.has(p.id));
  const from = fresh.length > 0 ? fresh : pool;
  return weighted(from, weight);
}

/** One item at random, each as likely as its weight says. */
function weighted<T>(items: readonly T[], weight?: (item: T) => number): T {
  if (!weight) return items[randomInt(items.length)]!;
  const ws = items.map((i) => Math.max(1, Math.round(weight(i) * 100)));
  let r = randomInt(ws.reduce((a, b) => a + b, 0));
  for (let i = 0; i < items.length; i++) if ((r -= ws[i]!) < 0) return items[i]!;
  return items[items.length - 1]!;
}

/** A weight that gives each group the same total chance, however many items it holds. */
export function balanceBy<T>(items: readonly T[], group: (item: T) => string | undefined): (item: T) => number {
  const counts = new Map<string | undefined, number>();
  for (const i of items) counts.set(group(i), (counts.get(group(i)) ?? 0) + 1);
  const most = Math.max(1, ...counts.values());
  return (i) => most / (counts.get(group(i)) ?? most);
}

export const MAX_SEGMENTS = 12;

/** The options drawn on the wheel: everything when the pool is small, a random sample otherwise. */
export function buildSegments<T>(pool: readonly T[], max = MAX_SEGMENTS): T[] {
  return pool.length <= max ? shuffle(pool) : sample(pool, max);
}

/** Make sure the winner is drawn on the wheel by swapping it in for a random segment if needed. */
export function withWinner<T extends Identified>(segments: readonly T[], winner: T): T[] {
  if (segments.some((s) => s.id === winner.id)) return [...segments];
  if (segments.length === 0) return [winner];
  const out = [...segments];
  out[randomInt(out.length)] = winner;
  return out;
}

/**
 * The drum's position is counted in rows and repeats the segments in a loop. This is the
 * whole-row position, at least `minTravel` rows away in `direction` (1 rolls the rows up, -1 down),
 * that puts segment `index` in the centre.
 */
export function targetPosition(current: number, index: number, count: number, minTravel: number, direction: 1 | -1 = 1): number {
  const mod = (n: number) => ((n % count) + count) % count;
  if (direction === -1) {
    const start = Math.floor(current - minTravel);
    return start - mod(start - index);
  }
  const start = Math.ceil(current + minTravel);
  return start + mod(index - start);
}

/** Which segment sits in the centre of the drum at a given position. */
export function segmentAtCenter(position: number, count: number): number {
  return ((Math.round(position) % count) + count) % count;
}
