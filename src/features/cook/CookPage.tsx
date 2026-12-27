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
import { ErrorBoundary } from '@/components/shared/Errors';
import { Segmented } from '@/components/ui/choice';
import { Button } from '@/components/ui/button';
import { Card, EmptyState, SwitchRow } from '@/components/ui/primitives';
import { useMediaQuery } from '@/hooks/useAppChrome';
import { useApiSearch } from '@/hooks/useApiSearch';
import type { MealSummary } from '@/services/meals/types';
import { COOK_TAGS, MEAL_SLOT_LABEL, mealSlot, mealWeight } from '@/utils/moment';
import { balanceBy } from '@/utils/picker';
import { CookFiltersPanel, cookFilterSummary } from './CookFiltersPanel';
import { CookResult } from './CookResult';
import { MatchList, PantryEditor } from './IngredientsMode';
import { DEFAULT_WORLD, WORLD_EMOJI, WorldNote, WorldPicker, WorldResult, withArticle, worldCuisine, worldItemId } from './WorldMode';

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
  // World dishes: TheMealDB's dishes of one cuisine take the wheel; Sparkie's filters step aside.
  const world = worldCuisine(params.get('world'));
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
  const worldState = useApiSearch<MealSummary>(world ? `/api/meals/area/${encodeURIComponent(world.country)}` : null, 'Couldn’t load these dishes. Try again.');
  const worldMeals = useMemo(() => (worldState.status === 'done' ? worldState.results : []), [worldState]);
  const items = useMemo(
    () => (world ? worldMeals.map((m) => ({ id: worldItemId(m.id), label: m.name, emoji: WORLD_EMOJI })) : wheelPool.map((r) => ({ id: r.id, label: r.name, emoji: r.emoji }))),
    [world, worldMeals, wheelPool],
  );
  const recent = useMemo(() => recentIds(history, 'cook'), [history]);

  const showResult = (id: string) => {
    setSelectedId(id);
    if (!sideBySide) requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  // Read the clock on each render, so the lean follows the time while the app stays open.
  const slot = mealSlot();
  const lean = timeAware ? `${MEAL_SLOT_LABEL[slot]}: dishes for it are more likely` : null;
  // Most dishes are veg: give each diet the same share of spins.
  const balance = useMemo(() => balanceBy(items, (w) => getRecipe(w.id)?.diet), [items]);
  const picker = useWheelPicker(items, {
    recentIds: recent,
    allowRepeats,
    weight: (w) => (world ? 1 : balance(w) * (timeAware ? mealWeight(getRecipe(w.id)?.occasions ?? [], COOK_TAGS[slot]) : 1)),
    onPicked: (w) => {
      addHistory({ kind: 'cook', refId: w.id, title: w.label, emoji: w.emoji });
      showResult(w.id);
    },
  });

  const selected = !world && selectedId ? getRecipe(selectedId) : undefined;
  const worldPick = world && selectedId ? worldMeals.find((m) => worldItemId(m.id) === selectedId) : undefined;
  const match = !world && mode === 'ingredients' && selected ? matches.find((m) => m.recipe.id === selected.id) : undefined;
  const spinning = picker.phase === 'spinning';
  const cta = world ? `Pick ${withArticle(world.label)} dish` : mode === 'ingredients' ? 'Pick from my ingredients' : 'Pick My Dish';
  const setWorld = (label: string | null) => {
    setParams(label ? { world: label } : {}, { replace: true, preventScrollReset: true });
    setSelectedId(null);
  };

  return (
    <PickerLayout
      title="Cook"
      subtitle="Set the mood, spin the wheel, get a dish — with sides that go with it."
      filters={
        world ? (
          <div className="py-4">
            <WorldNote />
          </div>
        ) : (
          <CookFiltersPanel />
        )
      }
      filterCount={world ? 0 : countActiveCookFilters(filters)}
      filterSummary={world ? ['Off for world dishes'] : cookFilterSummary(filters)}
      onReset={() => resetFilters('cook')}
      onSaveDefaults={() => saveDefaults('cook')}
      above={
        <div className="mb-6 space-y-4">
          <div className="rounded-2xl border border-border bg-surface px-4 py-2">
            <SwitchRow
              id="world-dishes"
              label="World dishes"
              hint="Spin over another country’s dishes, from TheMealDB"
              checked={!!world}
              onCheckedChange={(on) => setWorld(on ? DEFAULT_WORLD : null)}
            />
          </div>
          {world && (
            <Card className="p-4 md:p-5">
              <WorldPicker value={world.label} onChange={setWorld} />
            </Card>
          )}
          {!world && (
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
          )}
          {!world && mode === 'ingredients' && (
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
          {lean && !world && <p className="text-center text-xs text-subtle">{lean}</p>}
          <p className="text-center text-sm text-muted" aria-live="polite">
            {world
              ? worldState.status === 'error'
                ? worldState.message
                : worldState.status === 'done'
                  ? `${worldMeals.length} ${world.label} dish${worldMeals.length === 1 ? '' : 'es'} from TheMealDB${worldMeals.length > 12 ? ' — the wheel shows 12, but any of them can win' : ''}.`
                  : `Loading ${world.label} dishes…`
              : mode === 'wheel'
              ? `${pool.length} dish${pool.length === 1 ? '' : 'es'} match${pool.length === 1 ? 'es' : ''} your filters${pool.length > 12 ? ' — the wheel shows 12, but any of them can win' : ''}.`
              : pantry.length
                ? `The wheel holds your ${Math.min(12, matches.length)} best match${matches.length === 1 ? '' : 'es'}.`
                : 'Add ingredients above to fill the wheel.'}
          </p>
          {!world && mode === 'wheel' && pool.length === 0 && (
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
            {world && worldPick ? (
              <WorldResult meal={worldPick} cuisine={world.label} spinning={spinning} onSpinAgain={() => void picker.spin()} />
            ) : world ? (
              <EmptyState emoji={WORLD_EMOJI} title="Your dish will appear here">
                Spin the wheel for {withArticle(world.label)} dish. Its recipe opens with TheMealDB’s ingredients and method.
              </EmptyState>
            ) : selected ? (
              <CookResult recipe={selected} spinning={spinning} onSpinAgain={() => void picker.spin()} match={match} />
            ) : mode === 'wheel' ? (
              <EmptyState emoji="🎡" title="Your dish will appear here">
                Spin the wheel. You’ll get the dish, the sides that go with it, a combined ingredient list and a cooking plan.
              </EmptyState>
            ) : null}
            {!world && mode === 'ingredients' && <MatchList matches={matches} selectedId={selectedId ?? undefined} onSelect={(m) => showResult(m.recipe.id)} />}
          </ErrorBoundary>
        </div>
      }
    />
  );
}

