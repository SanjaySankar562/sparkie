import type { OrderCategory, OrderSnackType } from '@/services/restaurants/order-catalog';
import { ORDER_CUISINE_FILTERS, type OrderCuisineFilter, type OrderFilters } from '@/services/restaurants/filter';
import { DELIVERY_PLATFORMS, type PlatformId } from '@/services/restaurants/platforms';
import { useStore } from '@/services/storage/store';
import { ChipGroup, FieldLabel, FilterSection, Segmented, Stepper, type Option } from '@/components/ui/choice';
import { Input, SwitchRow } from '@/components/ui/primitives';
import { DIET_OPTIONS, labelFor } from '@/features/shared/labels';
import { formatINR } from '@/utils/format';

export const ORDER_CATEGORY_OPTIONS: Option<OrderCategory>[] = [
  { value: 'breakfast', label: 'Breakfast', emoji: '🌅' },
  { value: 'lunch', label: 'Lunch', emoji: '🍱' },
  { value: 'dinner', label: 'Dinner', emoji: '🌙' },
  { value: 'snacks', label: 'Snacks', emoji: '🥨' },
  { value: 'street-food', label: 'Street food', emoji: '🛺' },
  { value: 'fast-food', label: 'Fast food', emoji: '🍔' },
  { value: 'desserts', label: 'Desserts', emoji: '🍨' },
  { value: 'drinks', label: 'Drinks', emoji: '🥤' },
  { value: 'healthy', label: 'Healthy', emoji: '🥗' },
  { value: 'party', label: 'Party food', emoji: '🎉' },
  { value: 'late-night', label: 'Late night', emoji: '🌃' },
];

export const ORDER_SNACK_OPTIONS: Option<OrderSnackType>[] = [
  { value: 'tea-time', label: 'Tea-time' },
  { value: 'evening', label: 'Evening' },
  { value: 'street', label: 'Street snacks' },
  { value: 'healthy', label: 'Healthy' },
  { value: 'sweet', label: 'Sweet' },
  { value: 'savoury', label: 'Savoury' },
  { value: 'fried', label: 'Fried' },
  { value: 'quick-bites', label: 'Quick bites' },
  { value: 'bakery', label: 'Bakery' },
];

const CUISINE_OPTIONS: Option<OrderCuisineFilter>[] = ORDER_CUISINE_FILTERS.map((c) => ({ value: c.id, label: c.label }));
const PLATFORM_OPTIONS: Option<PlatformId>[] = DELIVERY_PLATFORMS.map((p) => ({ value: p.id, label: p.name }));

export function orderFilterSummary(f: OrderFilters): string[] {
  const out: string[] = [];
  out.push(...f.categories.map((c) => labelFor(ORDER_CATEGORY_OPTIONS, c)));
  out.push(...f.snackTypes.map((s) => `${labelFor(ORDER_SNACK_OPTIONS, s)} snacks`));
  out.push(...f.cuisines.map((c) => labelFor(CUISINE_OPTIONS, c)));
  if (f.diet !== 'any') out.push(labelFor(DIET_OPTIONS, f.diet));
  if (f.budgetMax !== null) out.push(budgetLabel(f.budgetMax));
  if (f.style !== 'any') out.push(f.style === 'healthy' ? 'Healthy' : 'Indulgent');
  if (f.spice !== 'any') out.push(f.spice === 'mild' ? 'Mild' : 'Spicy');
  if (f.quickPrep) out.push('Quick to make');
  return out;
}

const budgetLabel = (max: number) => `≤ ${formatINR(max)}/person`;

function toBudget(v: string): number | null {
  const n = Number(v.replace(/[^\d]/g, ''));
  return v.trim() === '' || !Number.isFinite(n) ? null : Math.min(n, 1_000_000);
}

export function OrderFiltersPanel() {
  const f = useStore((s) => s.orderFilters);
  const set = useStore((s) => s.setOrderFilters);
  const platforms = useStore((s) => s.settings.orderPlatforms);
  const setSettings = useStore((s) => s.setSettings);

  return (
    <div>
      <FilterSection title="People & budget" summary={`${f.people} · ${f.budgetMax !== null ? budgetLabel(f.budgetMax) : 'any budget'}`} defaultOpen>
        <Stepper label="Number of people" value={f.people} min={1} max={30} onChange={(people) => set({ people })} suffix={(n) => (n === 1 ? 'person' : 'people')} />
        <label className="block text-sm">
          <span className="mb-1 block text-xs font-medium text-muted">Max ₹ per person</span>
          <Input inputMode="numeric" placeholder="No limit" value={f.budgetMax ?? ''} onChange={(e) => set({ budgetMax: toBudget(e.target.value) })} />
        </label>
        <p className="text-xs text-muted">
          {f.budgetMax !== null && f.people > 1 ? `About ${formatINR(f.budgetMax * f.people)} for the whole order. ` : ''}Matched against typical delivery-app prices, not live menus.
        </p>
      </FilterSection>

      <FilterSection title="What kind of food" summary={f.categories.length ? `${f.categories.length} selected` : 'Any'} defaultOpen>
        <ChipGroup label="Food categories" options={ORDER_CATEGORY_OPTIONS} value={f.categories} onChange={(categories) => set({ categories })} />
        <FieldLabel>Snack type</FieldLabel>
        <ChipGroup label="Snack types" options={ORDER_SNACK_OPTIONS} value={f.snackTypes} onChange={(snackTypes) => set({ snackTypes })} />
      </FilterSection>

      <FilterSection title="Cuisine" summary={f.cuisines.length ? f.cuisines.map((c) => labelFor(CUISINE_OPTIONS, c)).join(', ') : 'Any'}>
        <ChipGroup label="Cuisines" options={CUISINE_OPTIONS} value={f.cuisines} onChange={(cuisines) => set({ cuisines })} />
      </FilterSection>

      <FilterSection title="Diet" summary={labelFor(DIET_OPTIONS, f.diet)}>
        <Segmented label="Dietary preference" options={DIET_OPTIONS} value={f.diet} onChange={(diet) => set({ diet })} />
      </FilterSection>

      <FilterSection title="Mood" summary={orderFilterSummary({ ...f, categories: [], snackTypes: [], cuisines: [], diet: 'any', budgetMax: null }).join(', ') || 'Any'}>
        <FieldLabel>Healthy or indulgent</FieldLabel>
        <Segmented
          label="Healthy or indulgent"
          options={[
            { value: 'any', label: 'Any' },
            { value: 'healthy', label: 'Healthy', emoji: '🥗' },
            { value: 'indulgent', label: 'Indulgent', emoji: '🍟' },
          ]}
          value={f.style}
          onChange={(style) => set({ style })}
        />
        <FieldLabel>Spice</FieldLabel>
        <Segmented
          label="Spice"
          options={[
            { value: 'any', label: 'Any' },
            { value: 'mild', label: 'Not spicy' },
            { value: 'spicy', label: 'Spicy', emoji: '🌶️' },
          ]}
          value={f.spice}
          onChange={(spice) => set({ spice })}
        />
        <SwitchRow id="order-quick" label="Quick to prepare" hint="Dishes restaurants usually make fast. Actual delivery time is shown in the delivery app." checked={f.quickPrep} onCheckedChange={(quickPrep) => set({ quickPrep })} />
      </FilterSection>

      <FilterSection title="Delivery apps" summary={platforms.length ? `${platforms.length} selected` : 'None'}>
        <ChipGroup label="Delivery platforms to show" options={PLATFORM_OPTIONS} value={platforms} onChange={(orderPlatforms) => setSettings({ orderPlatforms })} />
      </FilterSection>
    </div>
  );
}
