import type { OrderCategory, OrderSnackType } from '@/services/restaurants/order-catalog';
import { ORDER_CUISINE_FILTERS, perPersonBudget, type OrderCuisineFilter, type OrderFilters } from '@/services/restaurants/filter';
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
  if (f.budgetMin !== null || f.budgetMax !== null) out.push(budgetLabel(f));
  if (f.size !== 'any') out.push(f.size === 'light' ? 'Light' : 'Full meal');
  if (f.style !== 'any') out.push(f.style === 'healthy' ? 'Healthy' : 'Indulgent');
  if (f.spice !== 'any') out.push(f.spice === 'mild' ? 'Mild' : 'Spicy');
  if (f.taste !== 'any') out.push(f.taste === 'sweet' ? 'Sweet' : 'Savoury');
  if (f.group !== 'any') out.push(f.group === 'group' ? 'Group order' : 'Individual');
  if (f.quickPrep) out.push('Quick to make');
  return out;
}

function budgetLabel(f: OrderFilters): string {
  const unit = f.budgetMode === 'per-person' ? '/person' : ' total';
  if (f.budgetMin !== null && f.budgetMax !== null) return `${formatINR(f.budgetMin)}–${formatINR(f.budgetMax)}${unit}`;
  if (f.budgetMax !== null) return `≤ ${formatINR(f.budgetMax)}${unit}`;
  return `≥ ${formatINR(f.budgetMin!)}${unit}`;
}

function toBudget(v: string): number | null {
  const n = Number(v.replace(/[^\d]/g, ''));
  return v.trim() === '' || !Number.isFinite(n) ? null : Math.min(n, 1_000_000);
}

export function OrderFiltersPanel() {
  const f = useStore((s) => s.orderFilters);
  const set = useStore((s) => s.setOrderFilters);
  const platforms = useStore((s) => s.settings.orderPlatforms);
  const allowRepeats = useStore((s) => s.settings.allowRepeats);
  const setSettings = useStore((s) => s.setSettings);
  const pp = perPersonBudget(f);
  const invalidBudget = f.budgetMin !== null && f.budgetMax !== null && f.budgetMin > f.budgetMax;

  return (
    <div>
      <FilterSection title="People & budget" summary={f.budgetMax !== null || f.budgetMin !== null ? budgetLabel(f) : `${f.people} · any budget`} defaultOpen>
        <Stepper label="Number of people" value={f.people} min={1} max={30} onChange={(people) => set({ people })} suffix={(n) => (n === 1 ? 'person' : 'people')} />
        <Segmented
          label="Budget applies to"
          options={[
            { value: 'per-person', label: 'Per person' },
            { value: 'total', label: 'Whole order' },
          ]}
          value={f.budgetMode}
          onChange={(budgetMode) => set({ budgetMode })}
        />
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm">
            <span className="mb-1 block text-xs font-medium text-muted">Min ₹</span>
            <Input inputMode="numeric" placeholder="No min" value={f.budgetMin ?? ''} onChange={(e) => set({ budgetMin: toBudget(e.target.value) })} aria-invalid={invalidBudget} />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-xs font-medium text-muted">Max ₹</span>
            <Input inputMode="numeric" placeholder="No max" value={f.budgetMax ?? ''} onChange={(e) => set({ budgetMax: toBudget(e.target.value) })} aria-invalid={invalidBudget} />
          </label>
        </div>
        {invalidBudget ? (
          <p className="text-xs text-danger">The minimum is higher than the maximum.</p>
        ) : (
          f.budgetMode === 'total' &&
          f.people > 1 &&
          (pp.min !== null || pp.max !== null) && (
            <p className="text-xs text-muted">
              ≈ {pp.min !== null ? formatINR(pp.min) : '₹0'}–{pp.max !== null ? formatINR(pp.max) : 'any'} per person
            </p>
          )
        )}
        <p className="text-xs text-muted">Matched against typical delivery-app prices, not live menus.</p>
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

      <FilterSection title="Mood" summary={orderFilterSummary({ ...f, categories: [], snackTypes: [], cuisines: [], diet: 'any', budgetMin: null, budgetMax: null }).join(', ') || 'Any'}>
        <FieldLabel>Meal size</FieldLabel>
        <Segmented
          label="Meal size"
          options={[
            { value: 'any', label: 'Any' },
            { value: 'light', label: 'Light' },
            { value: 'full', label: 'Full meal' },
          ]}
          value={f.size}
          onChange={(size) => set({ size })}
        />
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
        <FieldLabel>Sweet or savoury</FieldLabel>
        <Segmented
          label="Sweet or savoury"
          options={[
            { value: 'any', label: 'Any' },
            { value: 'sweet', label: 'Sweet' },
            { value: 'savoury', label: 'Savoury' },
          ]}
          value={f.taste}
          onChange={(taste) => set({ taste })}
        />
        <FieldLabel>Order type</FieldLabel>
        <Segmented
          label="Individual or group"
          options={[
            { value: 'any', label: 'Any' },
            { value: 'individual', label: 'Individual' },
            { value: 'group', label: 'Group / sharing' },
          ]}
          value={f.group}
          onChange={(group) => set({ group })}
        />
        <SwitchRow id="order-quick" label="Quick to prepare" hint="Dishes restaurants usually make fast. Actual delivery time is shown in the delivery app." checked={f.quickPrep} onCheckedChange={(quickPrep) => set({ quickPrep })} />
      </FilterSection>

      <FilterSection title="Delivery apps" summary={platforms.length ? `${platforms.length} selected` : 'None'}>
        <ChipGroup label="Delivery platforms to show" options={PLATFORM_OPTIONS} value={platforms} onChange={(orderPlatforms) => setSettings({ orderPlatforms })} />
      </FilterSection>

      <FilterSection title="Wheel">
        <SwitchRow id="order-repeats" label="Allow repeats" hint="Off: avoids your last 5 picks" checked={allowRepeats} onCheckedChange={(v) => setSettings({ allowRepeats: v })} />
      </FilterSection>
    </div>
  );
}
