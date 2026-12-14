import { useId, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import type { DietPreference } from '@/types/food';
import { RECIPES } from '@/services/recipes/catalog';
import { CUISINES } from '@/services/recipes/cuisines';
import { DEFAULT_COOK_FILTERS } from '@/services/recipes/filter';
import { DEFAULT_ORDER_FILTERS } from '@/services/restaurants/filter';
import { ORDER_ITEMS } from '@/services/restaurants/order-catalog';
import { INGREDIENTS, ingredientInfo, matchIngredient } from '@/services/ingredients/catalog';
import { WATCH_GENRES } from '@/services/streaming/genres';
import { DEFAULT_WATCH_PREFS, useStore } from '@/services/storage/store';
import { ChipGroup, FieldLabel, Segmented } from '@/components/ui/choice';
import { Button } from '@/components/ui/button';
import { Card, SectionTitle } from '@/components/ui/primitives';
import { SuggestInput } from '@/components/ui/SuggestInput';
import { ALL_CUISINE_LABELS, DIET_OPTIONS, INDIAN_CUISINE_OPTIONS, INTERNATIONAL_CUISINE_OPTIONS } from '@/features/shared/labels';

const DISH_NAMES = new Map<string, string[]>();
for (const d of [...RECIPES.filter((r) => r.kind !== 'side'), ...ORDER_ITEMS]) {
  const key = d.name.toLowerCase();
  DISH_NAMES.set(key, [...(DISH_NAMES.get(key) ?? []), d.id]);
}
const DISH_LABEL = new Map<string, string>([...RECIPES, ...ORDER_ITEMS].map((d) => [d.id, d.name]));

/** Exact name first; otherwise a partial name that matches exactly one dish ("upma" → Rava Upma). */
function findDishIds(text: string): string[] | null {
  const q = text.toLowerCase();
  const exact = DISH_NAMES.get(q);
  if (exact) return exact;
  const partial = [...DISH_NAMES.keys()].filter((name) => name.includes(q));
  return partial.length === 1 ? DISH_NAMES.get(partial[0]!)! : null;
}

function RemovableChips({ items, label, onRemove }: { items: string[]; label: (v: string) => string; onRemove: (v: string) => void }) {
  if (!items.length) return <p className="text-sm text-subtle">None</p>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((v) => (
        <li key={v}>
          <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 py-1 pr-1 pl-3 text-sm">
            {label(v)}
            <button type="button" onClick={() => onRemove(v)} className="grid size-5 place-items-center rounded-full hover:bg-black/10" aria-label={`Stop excluding ${label(v)}`}>
              <X className="size-3" />
            </button>
          </span>
        </li>
      ))}
    </ul>
  );
}

function AddByName({ placeholder, suggestions, onAdd }: { placeholder: string; suggestions: string[]; onAdd: (text: string) => boolean }) {
  const [text, setText] = useState('');
  const id = useId();
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim() && onAdd(text.trim())) setText('');
      }}
    >
      <label htmlFor={`${id}-in`} className="sr-only">
        {placeholder}
      </label>
      <SuggestInput
        id={`${id}-in`}
        value={text}
        onValueChange={setText}
        suggestions={suggestions}
        onPick={(s) => {
          if (onAdd(s)) setText('');
        }}
        placeholder={placeholder}
      />
      <Button type="submit" variant="secondary" aria-label="Add exclusion">
        <Plus /> Add
      </Button>
    </form>
  );
}

export function PreferencesTab() {
  const defaults = useStore((s) => s.defaults);
  const setDefaults = useStore((s) => s.setDefaults);
  const setCookFilters = useStore((s) => s.setCookFilters);
  const setOrderFilters = useStore((s) => s.setOrderFilters);
  const exclusions = useStore((s) => s.exclusions);
  const addExclusion = useStore((s) => s.addExclusion);
  const removeExclusion = useStore((s) => s.removeExclusion);

  const setDiet = (diet: DietPreference) => {
    setDefaults({ cook: { ...defaults.cook, diet }, order: { ...defaults.order, diet } });
    setCookFilters({ diet });
    setOrderFilters({ diet });
  };
  const setCuisines = (cuisines: string[]) => {
    setDefaults({ cook: { ...defaults.cook, cuisines } });
    setCookFilters({ cuisines });
  };
  const toggleExclusion = (kind: 'cuisines' | 'genres', next: string[]) => {
    const current = exclusions[kind];
    for (const v of next) if (!current.includes(v)) addExclusion(kind, v);
    for (const v of current) if (!next.includes(v)) removeExclusion(kind, v);
  };

  return (
    <div className="space-y-6">
      <Card className="space-y-4 p-5">
        <SectionTitle>Food preferences</SectionTitle>
        <div>
          <FieldLabel>Diet</FieldLabel>
          <Segmented label="Diet" options={DIET_OPTIONS} value={defaults.cook.diet} onChange={setDiet} />
          <p className="mt-1 text-xs text-muted">Applied to Cook and Order. You can still change it in the filters for one spin.</p>
        </div>
        <div>
          <FieldLabel>Cuisines you cook</FieldLabel>
          <ChipGroup label="Preferred Indian cuisines" options={INDIAN_CUISINE_OPTIONS} value={defaults.cook.cuisines} onChange={setCuisines} />
          <div className="h-2" />
          <ChipGroup label="Preferred international cuisines" options={INTERNATIONAL_CUISINE_OPTIONS} value={defaults.cook.cuisines} onChange={setCuisines} />
          <p className="mt-1 text-xs text-muted">The Cook wheel only picks from these. Leave all off to include every cuisine.</p>
        </div>
      </Card>

      <Card className="space-y-5 p-5">
        <div>
          <SectionTitle>Never suggest</SectionTitle>
          <p className="text-sm text-muted">Exclusions apply everywhere, including side dishes and add-ons.</p>
        </div>
        <div className="space-y-2">
          <FieldLabel>Dishes</FieldLabel>
          <AddByName
            placeholder="Dish name, e.g. Rava Upma"
            suggestions={[...DISH_NAMES.keys()].map((k) => DISH_LABEL.get(DISH_NAMES.get(k)![0]!)!)}
            onAdd={(text) => {
              const ids = findDishIds(text);
              if (!ids) {
                toast.warning(`No single dish matches “${text}”. Pick one from the suggestions.`);
                return false;
              }
              ids.forEach((id) => addExclusion('dishes', id));
              return true;
            }}
          />
          <RemovableChips items={exclusions.dishes} label={(id) => DISH_LABEL.get(id) ?? id} onRemove={(id) => removeExclusion('dishes', id)} />
        </div>
        <div className="space-y-2">
          <FieldLabel>Ingredients</FieldLabel>
          <AddByName
            placeholder="Ingredient, e.g. mushroom"
            suggestions={INGREDIENTS.filter((i) => !i.staple).map((i) => i.name)}
            onAdd={(text) => {
              const id = matchIngredient(text);
              if (!id) {
                toast.warning(`“${text}” isn’t in Sparkie’s ingredient list`);
                return false;
              }
              addExclusion('ingredients', id);
              return true;
            }}
          />
          <RemovableChips items={exclusions.ingredients} label={(id) => ingredientInfo(id)?.name ?? id} onRemove={(id) => removeExclusion('ingredients', id)} />
        </div>
        <div className="space-y-2">
          <FieldLabel>Cuisines</FieldLabel>
          <ChipGroup label="Excluded cuisines" options={CUISINES.map((c) => ({ value: c.id, label: ALL_CUISINE_LABELS[c.id] ?? c.id }))} value={exclusions.cuisines} onChange={(v) => toggleExclusion('cuisines', v)} />
        </div>
        <div className="space-y-2">
          <FieldLabel>Movie & series genres</FieldLabel>
          <ChipGroup label="Excluded genres" options={WATCH_GENRES.map((g) => ({ value: g.id, label: g.label }))} value={exclusions.genres} onChange={(v) => toggleExclusion('genres', v)} />
        </div>
      </Card>

      <Card className="space-y-3 p-5">
        <SectionTitle>Default filters</SectionTitle>
        <p className="text-sm text-muted">“Reset” in a filter panel goes back to your defaults. Save the current filters as your default with “Save as default” in any tab.</p>
        <Button
          variant="outline"
          onClick={() => {
            setDefaults({ cook: DEFAULT_COOK_FILTERS, order: DEFAULT_ORDER_FILTERS, watch: DEFAULT_WATCH_PREFS });
            toast.success('Defaults restored');
          }}
        >
          Restore Sparkie’s defaults
        </Button>
      </Card>
    </div>
  );
}
