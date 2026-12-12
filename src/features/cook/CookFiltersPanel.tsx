import type { CostTier, Equipment } from '@/types/food';
import { ChipGroup, FieldLabel, FilterSection, Segmented, Stepper, type Option } from '@/components/ui/choice';
import { SwitchRow } from '@/components/ui/primitives';
import type { CookFilters } from '@/services/recipes/filter';
import { useStore } from '@/services/storage/store';
import {
  CATEGORY_OPTIONS,
  DIET_OPTIONS,
  DIFFICULTY_OPTIONS,
  EQUIPMENT_LABEL,
  INDIAN_CUISINE_OPTIONS,
  INTERNATIONAL_CUISINE_OPTIONS,
  OCCASION_OPTIONS,
  SNACK_TYPE_OPTIONS,
  ALL_CUISINE_LABELS,
  labelFor,
} from '@/features/shared/labels';

const TIME_OPTIONS: Option<string>[] = [
  { value: 'any', label: 'Any time' },
  { value: '15', label: '≤ 15 min' },
  { value: '30', label: '≤ 30 min' },
  { value: '45', label: '≤ 45 min' },
  { value: '60', label: '≤ 1 hour' },
];

const COST_OPTIONS: Option<string>[] = [
  { value: '3', label: 'Any budget' },
  { value: '1', label: '₹ Budget' },
  { value: '2', label: '₹₹ Up to moderate' },
];

const MISSING_EQUIPMENT: Option<Equipment>[] = (['oven', 'pressure-cooker', 'blender', 'steamer'] as const).map((e) => ({ value: e, label: `No ${EQUIPMENT_LABEL[e].toLowerCase()}` }));

export function cookFilterSummary(f: CookFilters): string[] {
  const out: string[] = [];
  out.push(...f.categories.map((c) => labelFor(CATEGORY_OPTIONS, c)));
  out.push(...f.snackTypes.map((s) => `${labelFor(SNACK_TYPE_OPTIONS, s)} snacks`));
  out.push(...f.cuisines.map((c) => ALL_CUISINE_LABELS[c] ?? c));
  if (f.diet !== 'any') out.push(labelFor(DIET_OPTIONS, f.diet));
  if (f.glutenFree) out.push('Gluten-free');
  if (f.dairyFree) out.push('Dairy-free');
  if (f.maxMinutes !== null) out.push(`≤ ${f.maxMinutes} min`);
  out.push(...f.occasions.map((o) => labelFor(OCCASION_OPTIONS, o)));
  out.push(...f.difficulty.map((d) => labelFor(DIFFICULTY_OPTIONS, d)));
  if (f.maxCost !== 3) out.push(f.maxCost === 1 ? '₹ Budget' : '≤ ₹₹');
  out.push(...f.missingEquipment.map((e) => `No ${EQUIPMENT_LABEL[e].toLowerCase()}`));
  if (f.spice !== 'any') out.push(f.spice === 'mild' ? 'Mild' : 'Spicy');
  if (f.style !== 'any') out.push(f.style === 'healthy' ? 'Healthy' : 'Indulgent');
  if (f.fewIngredients) out.push('Few ingredients');
  return out;
}

export function CookFiltersPanel() {
  const f = useStore((s) => s.cookFilters);
  const set = useStore((s) => s.setCookFilters);
  const allowRepeats = useStore((s) => s.settings.allowRepeats);
  const setSettings = useStore((s) => s.setSettings);

  return (
    <div>
      <FilterSection title="People" summary={`${f.people}`} defaultOpen>
        <Stepper label="Number of people" value={f.people} min={1} max={20} onChange={(people) => set({ people })} suffix={(n) => (n === 1 ? 'person' : 'people')} />
        <p className="text-xs text-muted">Ingredient quantities scale to this.</p>
      </FilterSection>

      <FilterSection title="What kind of food" summary={f.categories.length ? `${f.categories.length} selected` : 'Any'} defaultOpen>
        <ChipGroup label="Food categories" options={CATEGORY_OPTIONS} value={f.categories} onChange={(categories) => set({ categories })} />
        <FieldLabel>Snack type</FieldLabel>
        <ChipGroup label="Snack types" options={SNACK_TYPE_OPTIONS} value={f.snackTypes} onChange={(snackTypes) => set({ snackTypes })} />
        <p className="text-xs text-muted">Snack types narrow the Snacks category (or pick snacks on their own).</p>
      </FilterSection>

      <FilterSection title="Time & occasion" summary={f.occasions.length ? `${f.occasions.length} selected` : 'Any'}>
        <ChipGroup label="Occasion" options={OCCASION_OPTIONS} value={f.occasions} onChange={(occasions) => set({ occasions })} />
      </FilterSection>

      <FilterSection title="Cuisine" summary={f.cuisines.length ? f.cuisines.map((c) => ALL_CUISINE_LABELS[c]).join(', ') : 'Any'}>
        <FieldLabel>Indian</FieldLabel>
        <ChipGroup label="Indian cuisines" options={INDIAN_CUISINE_OPTIONS} value={f.cuisines} onChange={(cuisines) => set({ cuisines })} />
        <FieldLabel>International</FieldLabel>
        <ChipGroup label="International cuisines" options={INTERNATIONAL_CUISINE_OPTIONS} value={f.cuisines} onChange={(cuisines) => set({ cuisines })} />
      </FilterSection>

      <FilterSection title="Diet" summary={labelFor(DIET_OPTIONS, f.diet)}>
        <Segmented label="Dietary preference" options={DIET_OPTIONS} value={f.diet} onChange={(diet) => set({ diet })} />
        <SwitchRow id="cook-gf" label="Gluten-free" checked={f.glutenFree} onCheckedChange={(glutenFree) => set({ glutenFree })} />
        <SwitchRow id="cook-df" label="Dairy-free" checked={f.dairyFree} onCheckedChange={(dairyFree) => set({ dairyFree })} />
      </FilterSection>

      <FilterSection title="Time & effort" summary={f.maxMinutes ? `≤ ${f.maxMinutes} min` : 'Any'}>
        <FieldLabel>Prep + cooking time</FieldLabel>
        <Segmented label="Maximum time" options={TIME_OPTIONS} value={f.maxMinutes === null ? 'any' : String(f.maxMinutes)} onChange={(v) => set({ maxMinutes: v === 'any' ? null : Number(v) })} />
        <FieldLabel>Difficulty</FieldLabel>
        <ChipGroup label="Difficulty" options={DIFFICULTY_OPTIONS} value={f.difficulty} onChange={(difficulty) => set({ difficulty })} />
        <SwitchRow id="cook-few" label="Few ingredients" hint="7 or fewer, not counting salt, oil and water" checked={f.fewIngredients} onCheckedChange={(fewIngredients) => set({ fewIngredients })} />
      </FilterSection>

      <FilterSection title="Budget" summary={f.maxCost === 3 ? 'Any' : f.maxCost === 1 ? '₹' : '≤ ₹₹'}>
        <Segmented label="Budget" options={COST_OPTIONS} value={String(f.maxCost)} onChange={(v) => set({ maxCost: Number(v) as CostTier })} />
        <p className="text-xs text-muted">Rough cost of ingredients at home, not exact prices.</p>
      </FilterSection>

      <FilterSection title="Kitchen equipment" summary={f.missingEquipment.length ? `${f.missingEquipment.length} missing` : 'Full kitchen'}>
        <p className="text-xs text-muted">Hide dishes that need something you don’t have. A stove is assumed.</p>
        <ChipGroup label="Equipment you don't have" options={MISSING_EQUIPMENT} value={f.missingEquipment} onChange={(missingEquipment) => set({ missingEquipment })} />
      </FilterSection>

      <FilterSection title="Taste" summary={[f.spice !== 'any' && f.spice, f.style !== 'any' && f.style].filter(Boolean).join(', ') || 'Any'}>
        <FieldLabel>Spice</FieldLabel>
        <Segmented
          label="Spice level"
          options={[
            { value: 'any', label: 'Any' },
            { value: 'mild', label: 'Mild / not spicy', emoji: '😌' },
            { value: 'spicy', label: 'Spicy', emoji: '🌶️' },
          ]}
          value={f.spice}
          onChange={(spice) => set({ spice })}
        />
        <FieldLabel>Style</FieldLabel>
        <Segmented
          label="Healthy or indulgent"
          options={[
            { value: 'any', label: 'Any' },
            { value: 'healthy', label: 'Healthy', emoji: '🥗' },
            { value: 'indulgent', label: 'Indulgent', emoji: '🧈' },
          ]}
          value={f.style}
          onChange={(style) => set({ style })}
        />
      </FilterSection>

      <FilterSection title="Wheel">
        <SwitchRow id="cook-repeats" label="Allow repeats" hint="Off: avoids your last 5 picks" checked={allowRepeats} onCheckedChange={(v) => setSettings({ allowRepeats: v })} />
      </FilterSection>
    </div>
  );
}
