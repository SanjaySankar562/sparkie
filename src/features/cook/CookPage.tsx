import { useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Dices, RotateCcw } from 'lucide-react';
import { PICKABLE_RECIPES, getRecipe } from '@/services/recipes/catalog';
import { countActiveCookFilters, filterRecipes } from '@/services/recipes/filter';
import { rankByInventory } from '@/services/ingredients/inventory';
import { recentIds, useStore } from '@/services/storage/store';
import { Wheel } from '@/components/wheel-picker/Wheel';
import { useWheelPicker } from '@/components/wheel-picker/useWheelPicker';
import { PickButton } from '@/components/wheel-picker/PickButton';
import { PickerLayout } from '@/components/filters/PickerLayout';
import { TimePickNote } from '@/features/shared/timePicks';
import { ErrorBoundary } from '@/components/shared/Errors';
import { Segmented } from '@/components/ui/choice';
import { Button } from '@/components/ui/button';
import { Card, EmptyState } from '@/components/ui/primitives';
import { useMediaQuery } from '@/hooks/useAppChrome';
import { COOK_TAGS, MEAL_SLOT_LABEL, mealSlot, mealWeight } from '@/utils/moment';
import { balanceBy } from '@/utils/picker';
import { CookFiltersPanel, cookFilterSummary } from './CookFiltersPanel';
import { CookResult } from './CookResult';
import { MatchList, PantryEditor } from './IngredientsMode';
import { MealDbResult } from './MealDbResult';
import { MEALDB_EMOJI, mealDbCuisinesFor, mealIdOf, mealItemId, useMealDbDishes } from './mealDbDishes';

type Mode = 'wheel' | 'ingredients';

const KEYBOARD_HOLD_MS = 1000;

/**
 * iPhones open the keyboard only for a focus made during the tap itself, and the ingredients box
 * appears a moment after it. A hidden stand-in takes the focus now; the box takes it over when it appears.
 */
function holdKeyboard() {
  const at = document.activeElement?.getBoundingClientRect();
  const stand = document.createElement('input');
  stand.setAttribute('aria-hidden', 'true');
  stand.tabIndex = -1;
  // At the tapped spot, so the page doesn't scroll; 16px so iOS doesn't zoom in.
  stand.style.cssText = `position:fixed;left:0;top:${at?.top ?? 0}px;width:1px;height:1px;opacity:0;font-size:16px`;
  document.body.append(stand);
  stand.focus();
  setTimeout(() => stand.remove(), KEYBOARD_HOLD_MS);
}

export default function CookPage() {
  const [params, setParams] = useSearchParams();
  const modeParam = params.get('mode');
  const mode: Mode = modeParam === 'ingredients' ? modeParam : 'wheel';
  const filters = useStore((s) => s.cookFilters);
  const exclusions = useStore((s) => s.exclusions);
  const history = useStore((s) => s.history);
  const pantry = useStore((s) => s.pantry);
  const allowRepeats = useStore((s) => s.settings.allowRepeats);
  const timeAware = useStore((s) => s.settings.timeAware);
  const addHistory = useStore((s) => s.addHistory);
  const resetFilters = useStore((s) => s.resetFilters);
  const saveDefaults = useStore((s) => s.saveDefaults);
  const sideBySide = useMediaQuery('(min-width: 1536px)');
  const resultRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Only after a tap on "Use my ingredients", not when the page opens on that mode.
  const [focusPantry, setFocusPantry] = useState(false);

  const pool = useMemo(() => filterRecipes(PICKABLE_RECIPES, filters, exclusions), [filters, exclusions]);
  const matches = useMemo(() => rankByInventory(pool, new Set(pantry)), [pool, pantry]);
  const wheelPool = useMemo(() => (mode === 'wheel' ? pool : matches.slice(0, 12).map((m) => m.recipe)), [mode, pool, matches]);
  // TheMealDB's dishes join the wheel for a cuisine it also has, when no filter but cuisine and kind of food is on.
  const mealCuisines = useMemo(() => (mode === 'wheel' ? mealDbCuisinesFor(filters) : []), [mode, filters]);
  const mealDb = useMealDbDishes(mealCuisines);
  const mealDishes = useMemo(() => (mode === 'wheel' && mealDb.status === 'done' ? mealDb.dishes : []), [mode, mealDb]);
  const items = useMemo(
    () => [...wheelPool.map((r) => ({ id: r.id, label: r.name, emoji: r.emoji })), ...mealDishes.map((m) => ({ id: mealItemId(m.id), label: m.name, emoji: MEALDB_EMOJI }))],
    [wheelPool, mealDishes],
  );
  const total = pool.length + mealDishes.length;
  const recent = useMemo(() => recentIds(history, 'cook'), [history]);

  const showResult = (id: string) => {
    setSelectedId(id);
    if (!sideBySide) requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  // Read the clock on each render, so the lean follows the time while the app stays open.
  const slot = mealSlot();
  const lean = timeAware ? `${MEAL_SLOT_LABEL[slot]}: dishes for it are more likely` : null;
  // Most dishes are veg: give each diet the same share of spins.
  const balance = useMemo(() => balanceBy(items.filter((w) => !mealIdOf(w.id)), (w) => getRecipe(w.id)?.diet), [items]);
  const picker = useWheelPicker(items, {
    recentIds: recent,
    allowRepeats,
    // A TheMealDB dish counts like one of the most common diet's dishes; it has no meal times to lean on.
    weight: (w) => (mealIdOf(w.id) ? 1 : balance(w)) * (timeAware ? mealWeight(getRecipe(w.id)?.occasions ?? [], COOK_TAGS[slot]) : 1),
    onPicked: (w) => {
      addHistory({ kind: 'cook', refId: w.id, title: w.label, emoji: w.emoji });
      showResult(w.id);
    },
  });

  const selected = selectedId ? getRecipe(selectedId) : undefined;
  const mealPick = selectedId ? mealDishes.find((m) => mealItemId(m.id) === selectedId) : undefined;
  const match = mode === 'ingredients' && selected ? matches.find((m) => m.recipe.id === selected.id) : undefined;
  const spinning = picker.phase === 'spinning';
  const cta = mode === 'ingredients' ? 'Pick from my ingredients' : 'Pick My Dish';

  return (
    <PickerLayout
      title="Cook"
      subtitle="Set the mood, spin the wheel, get a dish — with sides that go with it."
      filters={<CookFiltersPanel />}
      filterCount={countActiveCookFilters(filters)}
      filterSummary={cookFilterSummary(filters)}
      onReset={() => resetFilters('cook')}
      onSaveDefaults={() => saveDefaults('cook')}
      above={
        <div className="mb-6 space-y-4">
          <TimePickNote which="cook" />
          <Segmented
            label="How to pick"
            value={mode}
            onChange={(m) => {
              if (m === 'ingredients') {
                holdKeyboard();
                setFocusPantry(true);
              }
              setParams(m === 'wheel' ? {} : { mode: m }, { replace: true, preventScrollReset: true });
              setSelectedId(null);
            }}
            options={[
              { value: 'wheel', label: 'Spin from filters', emoji: '🎡' },
              { value: 'ingredients', label: 'Use my ingredients', emoji: '🧺' },
            ]}
          />
          {mode === 'ingredients' && (
            <Card className="p-4 md:p-5">
              <PantryEditor autoFocus={focusPantry} />
            </Card>
          )}
        </div>
      }
      wheel={
        <>
          <Wheel
            label="Dish wheel"
            segments={picker.segments}
            position={picker.position}
            spinning={spinning}
            winnerId={picker.winner?.id}
            onSpin={(direction) => void picker.spin(direction)}
            announcement={picker.announcement}
          />
          <PickButton onClick={() => void picker.spin()} spinning={spinning} disabled={items.length === 0}>
            <Dices /> {cta}
          </PickButton>
          {lean && <p className="text-center text-xs text-subtle">{lean}</p>}
          <p className="text-center text-sm text-muted" aria-live="polite">
            {mode === 'wheel'
              ? `${total} dish${total === 1 ? '' : 'es'} match${total === 1 ? 'es' : ''} your filters${mealDishes.length ? `, ${mealDishes.length} of them from TheMealDB (${MEALDB_EMOJI})` : ''}${total > 12 ? ' — the wheel shows 12, but any of them can win' : ''}.${mealDb.status === 'loading' ? ' Adding dishes from TheMealDB…' : mealDb.status === 'error' ? ` ${mealDb.message}` : ''}`
              : pantry.length
                ? `The wheel holds your ${Math.min(12, matches.length)} best match${matches.length === 1 ? '' : 'es'}.`
                : 'Add ingredients above to fill the wheel.'}
          </p>
          {mode === 'wheel' && total === 0 && mealDb.status !== 'loading' && (
            <EmptyState
              emoji="🍽️"
              title="No dishes match these filters"
              action={
                <Button variant="outline" onClick={() => resetFilters('cook')}>
                  <RotateCcw /> Reset filters
                </Button>
              }
            >
              Try removing a filter or two — for example cuisine or time.
            </EmptyState>
          )}
        </>
      }
      result={
        <div ref={resultRef} className="scroll-mt-20 space-y-6">
          <ErrorBoundary label="the result">
            {mealPick ? (
              <MealDbResult meal={mealPick} spinning={spinning} onSpinAgain={() => void picker.spin()} />
            ) : selected ? (
              <CookResult recipe={selected} spinning={spinning} onSpinAgain={() => void picker.spin()} match={match} />
            ) : mode === 'wheel' ? (
              <EmptyState emoji="🎡" title="Your dish will appear here">
                Spin the wheel. You’ll get the dish, the sides that go with it, a combined ingredient list and a cooking plan.
              </EmptyState>
            ) : null}
            {mode === 'ingredients' && <MatchList matches={matches} selectedId={selectedId ?? undefined} onSelect={(m) => showResult(m.recipe.id)} />}
          </ErrorBoundary>
        </div>
      }
    />
  );
}

