// "What suits right now": the time of day and day of the week, from the device clock.
// Picks lean towards what fits the moment (breakfast dishes in the morning, a film on a
// weekend night) but never rule anything out.

export type MealSlot = 'breakfast' | 'lunch' | 'tea' | 'dinner' | 'late';

/** How much more likely an item that suits the moment is, compared with one that doesn't. */
export const MOMENT_BOOST = 3;

export function mealSlot(now = new Date()): MealSlot {
  const h = now.getHours();
  if (h >= 5 && h < 11) return 'breakfast';
  if (h >= 11 && h < 16) return 'lunch';
  if (h >= 16 && h < 19) return 'tea';
  if (h >= 19 && h < 23) return 'dinner';
  return 'late';
}

export const MEAL_SLOT_LABEL: Record<MealSlot, string> = {
  breakfast: 'Breakfast time',
  lunch: 'Lunch time',
  tea: 'Tea time',
  dinner: 'Dinner time',
  late: 'Late night',
};

/** Recipe occasion tags that suit each slot. */
export const COOK_TAGS: Record<MealSlot, string[]> = {
  breakfast: ['breakfast', 'morning', 'brunch'],
  lunch: ['lunch', 'brunch', 'afternoon'],
  tea: ['tea-time', 'evening', 'afternoon'],
  dinner: ['dinner', 'evening'],
  late: ['late-night'],
};

/** Takeout categories that suit each slot. */
export const ORDER_TAGS: Record<MealSlot, string[]> = {
  breakfast: ['breakfast'],
  lunch: ['lunch'],
  tea: ['snacks', 'street-food'],
  dinner: ['dinner'],
  late: ['late-night'],
};

/** A pick weight: boosted when any of the item's tags suits the current slot. */
export function mealWeight(tags: readonly string[], suits: readonly string[]): number {
  return tags.some((t) => suits.includes(t)) ? MOMENT_BOOST : 1;
}

/**
 * Watch: late on a night before a workday, a series episode fits better than a full film; on a
 * weekend (Friday evening to Sunday afternoon) a film does. Other times, no lean.
 */
export function watchLean(now = new Date()): { media: 'movie' | 'tv'; label: string } | null {
  const day = now.getDay(); // 0 Sunday … 6 Saturday
  const h = now.getHours();
  const weekend = (day === 5 && h >= 17) || day === 6 || (day === 0 && h < 17);
  if (weekend) return { media: 'movie', label: 'Weekend: films are more likely' };
  if (h >= 21 || h < 5) return { media: 'tv', label: 'Late on a weeknight: series are more likely' };
  return null;
}
