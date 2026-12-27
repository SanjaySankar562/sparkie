import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Dices, RotateCcw } from 'lucide-react';
import { ORDER_ITEMS, getOrderItem } from '@/services/restaurants/order-catalog';
import { countActiveOrderFilters, filterOrderItems } from '@/services/restaurants/filter';
import { recentIds, useStore } from '@/services/storage/store';
import { Wheel } from '@/components/wheel-picker/Wheel';
import { useWheelPicker } from '@/components/wheel-picker/useWheelPicker';
import { PickButton } from '@/components/wheel-picker/PickButton';
import { PickerLayout } from '@/components/filters/PickerLayout';
import { TimePickNote } from '@/features/shared/timePicks';
import { ErrorBoundary } from '@/components/shared/Errors';
import { Button } from '@/components/ui/button';
import { Card, EmptyState } from '@/components/ui/primitives';
import { useMediaQuery } from '@/hooks/useAppChrome';
import { MEAL_SLOT_LABEL, ORDER_TAGS, mealSlot, mealWeight } from '@/utils/moment';
import { balanceBy } from '@/utils/picker';
import { OrderFiltersPanel, orderFilterSummary } from './OrderFiltersPanel';
import { OrderResult } from './OrderResult';
import { DeliveryArea } from './DeliveryArea';

export default function OrderPage() {
  const filters = useStore((s) => s.orderFilters);
  const exclusions = useStore((s) => s.exclusions);
  const history = useStore((s) => s.history);
  const allowRepeats = useStore((s) => s.settings.allowRepeats);
  const timeAware = useStore((s) => s.settings.timeAware);
  const addHistory = useStore((s) => s.addHistory);
  const resetFilters = useStore((s) => s.resetFilters);
  const saveDefaults = useStore((s) => s.saveDefaults);
  const sideBySide = useMediaQuery('(min-width: 1536px)');
  const resultRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // The chat helper links here with ?pick=<id>: show that item, then tidy the address.
  const [params, setParams] = useSearchParams();
  const pick = params.get('pick');
  useEffect(() => {
    if (!pick) return;
    if (getOrderItem(pick)) {
      setSelectedId(pick);
      if (!sideBySide) requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
    setParams({}, { replace: true, preventScrollReset: true });
  }, [pick, setParams, sideBySide]);

  const pool = useMemo(() => filterOrderItems(ORDER_ITEMS, filters, exclusions), [filters, exclusions]);
  const items = useMemo(() => pool.map((o) => ({ id: o.id, label: o.name, emoji: o.emoji })), [pool]);
  const recent = useMemo(() => recentIds(history, 'order'), [history]);

  const slot = mealSlot();
  const lean = timeAware ? `${MEAL_SLOT_LABEL[slot]}: dishes for it are more likely` : null;
  // Most dishes are veg: give each diet the same share of spins.
  const balance = useMemo(() => balanceBy(items, (w) => getOrderItem(w.id)?.diet), [items]);
  const picker = useWheelPicker(items, {
    recentIds: recent,
    allowRepeats,
    weight: (w) => balance(w) * (timeAware ? mealWeight(getOrderItem(w.id)?.categories ?? [], ORDER_TAGS[slot]) : 1),
    onPicked: (w) => {
      addHistory({ kind: 'order', refId: w.id, title: w.label, emoji: w.emoji });
      setSelectedId(w.id);
      if (!sideBySide) requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    },
  });
  const selected = selectedId ? getOrderItem(selectedId) : undefined;
  const spinning = picker.phase === 'spinning';

  return (
    <PickerLayout
      title="Order"
      subtitle="Tell us your budget and mood — we’ll pick the food and point you to where to order it."
      filters={<OrderFiltersPanel />}
      filterCount={countActiveOrderFilters(filters)}
      filterSummary={orderFilterSummary(filters)}
      onReset={() => resetFilters('order')}
      onSaveDefaults={() => saveDefaults('order')}
      above={
        <div className="mb-6 space-y-4">
          <TimePickNote which="order" />
          <Card className="p-4 md:p-5">
            <DeliveryArea />
          </Card>
        </div>
      }
      wheel={
        <>
          <Wheel
            label="Food wheel"
            segments={picker.segments}
            position={picker.position}
            spinning={spinning}
            winnerId={picker.winner?.id}
            onSpin={(direction) => void picker.spin(direction)}
            announcement={picker.announcement}
          />
          <PickButton onClick={() => void picker.spin()} spinning={spinning} disabled={items.length === 0}>
            <Dices /> Pick My Food
          </PickButton>
          {lean && <p className="text-center text-xs text-subtle">{lean}</p>}
          <p className="text-center text-sm text-muted" aria-live="polite">
            {pool.length} option{pool.length === 1 ? '' : 's'} match{pool.length === 1 ? 'es' : ''} your filters{pool.length > 12 ? ' — any of them can win' : ''}.
          </p>
          {pool.length === 0 && (
            <EmptyState
              emoji="🛵"
              title="Nothing matches"
              action={
                <Button variant="outline" onClick={() => resetFilters('order')}>
                  <RotateCcw /> Reset filters
                </Button>
              }
            >
              Try a bigger budget or fewer filters.
            </EmptyState>
          )}
        </>
      }
      result={
        <div ref={resultRef} className="scroll-mt-20">
          <ErrorBoundary label="the result">
            {selected ? (
              <OrderResult item={selected} spinning={spinning} onSpinAgain={() => void picker.spin()} />
            ) : (
              <EmptyState emoji="🛵" title="Your pick will appear here">
                You’ll get a dish with add-ons that fit your budget, an estimated total and links to order it.
              </EmptyState>
            )}
          </ErrorBoundary>
        </div>
      }
    />
  );
}
