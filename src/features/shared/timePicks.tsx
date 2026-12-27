// On each visit, while "Suit picks to the time" is on, Cook and Order open with the kind of
// food that fits the time of day already chosen. A kind of food saved as a default wins.
import { create } from 'zustand';
import type { CookFilters } from '@/services/recipes/filter';
import type { OrderFilters } from '@/services/restaurants/filter';
import { useStore } from '@/services/storage/store';
import { mealSlot, type MealSlot } from '@/utils/moment';

type CookCategory = CookFilters['categories'][number];
type OrderCategory = OrderFilters['categories'][number];

export const COOK_TIME_CATEGORIES: Record<MealSlot, CookCategory[]> = {
  breakfast: ['breakfast'],
  lunch: ['lunch'],
  tea: ['snacks'],
  dinner: ['dinner'],
  late: ['snacks', 'desserts'],
};

export const ORDER_TIME_CATEGORIES: Record<MealSlot, OrderCategory[]> = {
  breakfast: ['breakfast'],
  lunch: ['lunch'],
  tea: ['snacks', 'street-food'],
  dinner: ['dinner'],
  late: ['late-night'],
};

const WHEN: Record<MealSlot, string> = {
  breakfast: 'the morning',
  lunch: 'lunchtime',
  tea: 'tea time',
  dinner: 'dinner time',
  late: 'late at night',
};

const COOK_WHAT: Record<MealSlot, string> = { breakfast: 'Breakfast', lunch: 'Lunch', tea: 'Snacks', dinner: 'Dinner', late: 'Snacks and desserts' };
const ORDER_WHAT: Record<MealSlot, string> = { breakfast: 'Breakfast', lunch: 'Lunch', tea: 'Snacks and street food', dinner: 'Dinner', late: 'Late-night food' };

const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));

/**
 * What to pre-pick and what Undo goes back to, or null when the setting is off or a saved default wins.
 * Already picked (an earlier visit in the same part of the day): Undo goes back to any kind of food.
 */
export function timePick<C extends string>(target: C[], current: readonly C[], saved: readonly C[], timeAware: boolean): { categories: C[]; undoTo: C[] } | null {
  if (!timeAware || saved.length > 0) return null;
  return { categories: target, undoTo: same(target, current) ? [] : [...current] };
}

interface Picked {
  categories: string[];
  note: string;
  undo: () => void;
}

const usePicked = create<{ cook: Picked | null; order: Picked | null }>(() => ({ cook: null, order: null }));

/** Run once per page load, after the saved state is read. */
export function applyTimePicks(now = new Date()): void {
  const s = useStore.getState();
  const slot = mealSlot(now);
  const cook = timePick(COOK_TIME_CATEGORIES[slot], s.cookFilters.categories, s.defaults.cook.categories, s.settings.timeAware);
  const order = timePick(ORDER_TIME_CATEGORIES[slot], s.orderFilters.categories, s.defaults.order.categories, s.settings.timeAware);
  if (cook) s.setCookFilters({ categories: cook.categories });
  if (order) s.setOrderFilters({ categories: order.categories });
  const forget = (which: 'cook' | 'order') => usePicked.setState({ [which]: null });
  usePicked.setState({
    cook: cook && {
      categories: cook.categories,
      note: `${COOK_WHAT[slot]} picked for ${WHEN[slot]}`,
      undo: () => (useStore.getState().setCookFilters({ categories: cook.undoTo }), forget('cook')),
    },
    order: order && {
      categories: order.categories,
      note: `${ORDER_WHAT[slot]} picked for ${WHEN[slot]}`,
      undo: () => (useStore.getState().setOrderFilters({ categories: order.undoTo }), forget('order')),
    },
  });
}

/** "Snacks picked for tea time · Undo", until the person changes the kind of food or undoes it. */
export function TimePickNote({ which }: { which: 'cook' | 'order' }) {
  const picked = usePicked((p) => p[which]);
  const current = useStore((s) => (which === 'cook' ? s.cookFilters : s.orderFilters).categories);
  if (!picked || !same(picked.categories, current)) return null;
  return (
    <p className="text-sm text-muted">
      {picked.note}.{' '}
      <button type="button" onClick={picked.undo} className="font-medium text-accent underline underline-offset-2 hover:no-underline">
        Undo
      </button>
    </p>
  );
}
