import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, ExternalLink, Heart, Plus, RotateCcw, Search, ShoppingBag, Star } from 'lucide-react';
import type { AddOn, OrderItem } from '@/services/restaurants/order-catalog';
import { orderEstimate, perPersonBudget, remainingBudget, suggestAddOns } from '@/services/restaurants/filter';
import { DELIVERY_PLATFORMS, platformLink } from '@/services/restaurants/platforms';
import { api, ApiError } from '@/services/api/client';
import { useStore } from '@/services/storage/store';
import { useHealth } from '@/hooks/useHealth';
import { useOnline } from '@/hooks/useOnline';
import { Button } from '@/components/ui/button';
import { Badge, Card, Notice, Spinner } from '@/components/ui/primitives';
import { DishImage } from '@/components/shared/DishImage';
import { formatINR, formatRange } from '@/utils/format';
import { cn } from '@/utils/cn';
import { DIET_LABEL, SPICE_LABEL, cuisineLabel } from '@/features/shared/labels';
import { DietDot } from '@/features/cook/CookResult';
import { NotForMeButton } from '@/features/shared/NotForMe';
import { useDeliveryLocation } from './DeliveryArea';

interface Restaurant {
  id: string;
  name: string;
  address: string;
  rating?: number;
  ratingCount?: number;
  priceLevel?: number;
  openNow?: boolean;
  mapsUrl: string;
}

export function OrderResult({ item, onSpinAgain, spinning }: { item: OrderItem; onSpinAgain: () => void; spinning: boolean }) {
  const f = useStore((s) => s.orderFilters);
  const exclusions = useStore((s) => s.exclusions);
  const favorites = useStore((s) => s.favorites.orders);
  const toggleFavorite = useStore((s) => s.toggleFavoriteOrder);
  const platforms = useStore((s) => s.settings.orderPlatforms);
  const { area, coords } = useDeliveryLocation();
  const [addOnIds, setAddOnIds] = useState<string[]>([]);
  useEffect(() => setAddOnIds([]), [item.id]);

  const suggestions = useMemo(() => suggestAddOns(item, f, exclusions), [item, f, exclusions]);
  const chosen = suggestions.filter((s) => addOnIds.includes(s.addOn.id)).map((s) => s.addOn);
  const estimate = orderEstimate(item, chosen, f.people);
  const left = remainingBudget(item, chosen, f);
  const budget = perPersonBudget(f);
  const overBudget = budget.max !== null && estimate[0] > budget.max * f.people;
  const fav = favorites.includes(item.id);
  const ctx = { area, usingDeviceLocation: !!coords };
  const links = DELIVERY_PLATFORMS.filter((p) => platforms.includes(p.id)).map((p) => ({ ...platformLink(p.id, item, ctx), className: p.className }));

  const toggle = (a: AddOn) => setAddOnIds((ids) => (ids.includes(a.id) ? ids.filter((x) => x !== a.id) : [...ids, a.id]));

  return (
    <motion.div key={item.id} initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }} className="space-y-5">
      <Card className="overflow-hidden ring-2 ring-accent/40">
        <DishImage name={item.name} emoji={item.emoji} wiki={item.wiki} className="aspect-[16/9] w-full [container-type:inline-size]" />
        <div className="space-y-4 p-5">
          <div>
            <div className="mb-1 flex items-center gap-2 text-xs font-semibold tracking-wide text-accent uppercase">
              <ShoppingBag className="size-3.5" /> Order this · {cuisineLabel(item.cuisine)}
            </div>
            <h2 className="text-2xl font-bold md:text-3xl">{item.name}</h2>
            <p className="mt-1 text-muted">{item.description}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Badge>
              <DietDot diet={item.diet} className="size-2" /> {DIET_LABEL[item.diet]}
            </Badge>
            <Badge>{item.size === 'light' ? 'Light' : 'Full meal'}</Badge>
            {item.spice > 0 && <Badge>{SPICE_LABEL[item.spice]}</Badge>}
            {item.healthy && <Badge>Healthy pick</Badge>}
            {item.shareable && <Badge>Good for sharing</Badge>}
          </div>
          <p className="text-sm">
            <span className="font-semibold">Typically {formatRange(item.price)} per person</span>
            <span className="text-muted"> · estimate, not a live price</span>
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {links.map((l) => (
              <div key={l.platform} className={cn(l.platform === 'google-maps' && 'sm:col-span-2')}>
                <a href={l.href} target="_blank" rel="noopener noreferrer" className={cn('flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors', l.className)}>
                  {l.label} <ExternalLink className="size-4" aria-hidden />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
                {l.hint && <p className="mt-1 text-xs text-muted">{l.hint}</p>}
              </div>
            ))}
          </div>
          {links.length === 0 && <p className="text-sm text-muted">Choose delivery apps in the filters to get order links.</p>}
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={onSpinAgain} disabled={spinning}>
              <RotateCcw /> Choose another
            </Button>
            <Button variant="outline" aria-pressed={fav} onClick={() => toggleFavorite(item.id)}>
              <Heart className={cn(fav && 'fill-current text-accent')} /> {fav ? 'Saved' : 'Save'}
            </Button>
            <NotForMeButton id={item.id} name={item.name} />
          </div>
        </div>
      </Card>

      {suggestions.length > 0 && (
        <section aria-labelledby="addons-title" className="rounded-3xl bg-surface-2/70 p-4 md:p-5">
          <h3 id="addons-title" className="text-lg font-semibold">
            Make it a meal
          </h3>
          <p className="mb-3 text-sm text-muted">Optional add-ons that go with {item.name}{budget.max !== null ? ' and fit your budget' : ''}. Order just the main if you like.</p>
          <ul className="space-y-2">
            {suggestions.map(({ addOn, reason }) => {
              const on = addOnIds.includes(addOn.id);
              return (
                <li key={addOn.id} className={cn('flex items-center gap-3 rounded-2xl border p-3', on ? 'border-accent bg-accent-soft/50' : 'border-dashed border-border bg-surface')}>
                  <span className="text-2xl" aria-hidden>
                    {addOn.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="leading-tight font-semibold">
                      <DietDot diet={addOn.diet} className="mr-1.5 mb-0.5" />
                      {addOn.name}
                    </p>
                    <p className="text-sm text-muted">{reason}</p>
                    <p className="text-xs text-subtle">+ {formatRange(addOn.price)} per person (typical)</p>
                  </div>
                  <Button variant={on ? 'primary' : 'outline'} size="sm" className="shrink-0" aria-pressed={on} aria-label={`${on ? 'Remove' : 'Add'} ${addOn.name}`} onClick={() => toggle(addOn)}>
                    {on ? <Check /> : <Plus />} {on ? 'Added' : 'Add'}
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <Card className="space-y-2 p-5">
        <h3 className="text-lg font-semibold">Estimated order</h3>
        <ul className="space-y-1 text-sm">
          <li className="flex justify-between gap-3">
            <span>{item.name}</span>
            <span className="text-muted tabular-nums">{formatRange(item.price)}</span>
          </li>
          {chosen.map((a) => (
            <li key={a.id} className="flex justify-between gap-3">
              <span>+ {a.name}</span>
              <span className="text-muted tabular-nums">{formatRange(a.price)}</span>
            </li>
          ))}
        </ul>
        <div className="flex items-baseline justify-between gap-3 border-t border-border pt-2">
          <span className="font-semibold">
            Total for {f.people} {f.people === 1 ? 'person' : 'people'}
          </span>
          <span className="text-lg font-bold tabular-nums">{formatRange(estimate)}</span>
        </div>
        {overBudget ? (
          <Notice tone="warning" title="Likely over budget">
            Your budget is {formatINR(budget.max! * f.people)} in total. Remove an add-on or pick something else.
          </Notice>
        ) : (
          left !== null && <p className="text-xs text-muted">About {formatINR(Math.max(0, left))} per person left in your budget.</p>
        )}
        <p className="text-xs text-subtle">Typical menu prices before delivery fees and taxes. The delivery app shows the real price, availability and delivery time.</p>
      </Card>

      <Restaurants item={item} area={area} coords={coords} />
    </motion.div>
  );
}

function Restaurants({ item, area, coords }: { item: OrderItem; area: string; coords: { lat: number; lng: number } | null }) {
  const health = useHealth();
  const online = useOnline();
  const saved = useStore((s) => s.restaurants);
  const toggleRestaurant = useStore((s) => s.toggleRestaurant);
  const [state, setState] = useState<{ status: 'idle' | 'loading' | 'done'; results: Restaurant[]; error?: string }>({ status: 'idle', results: [] });
  useEffect(() => setState({ status: 'idle', results: [] }), [item.id]);

  if (!health?.places) {
    return (
      <p className="rounded-2xl bg-surface-2/70 px-4 py-3 text-sm text-muted">
        {online ? 'Restaurant search isn’t set up on this server.' : 'Restaurant search needs an internet connection.'} Use the links above to compare restaurants, ratings and delivery times in the delivery apps.
      </p>
    );
  }

  const canSearch = !!area.trim() || !!coords;
  const search = async () => {
    setState({ status: 'loading', results: [] });
    try {
      const res = await api<{ results: Restaurant[] }>('/api/restaurants/search', { method: 'POST', body: { dish: item.search, area: area.trim() || undefined, lat: coords?.lat, lng: coords?.lng } });
      setState({ status: 'done', results: res.results });
    } catch (e) {
      setState({ status: 'done', results: [], error: e instanceof ApiError ? e.message : 'Restaurant search failed.' });
    }
  };

  return (
    <Card className="space-y-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold">Restaurants for {item.name}</h3>
        <Button variant="outline" size="sm" onClick={() => void search()} disabled={!canSearch || state.status === 'loading' || !online}>
          <Search /> {state.status === 'done' ? 'Search again' : 'Find restaurants'}
        </Button>
      </div>
      {!canSearch && <p className="text-sm text-muted">Enter your area above (or use your location) to find restaurants.</p>}
      {state.status === 'loading' && (
        <p className="flex items-center gap-2 text-sm text-muted">
          <Spinner label="Searching" /> Searching Google Maps…
        </p>
      )}
      {state.error && (
        <Notice tone="warning">{state.error}</Notice>
      )}
      {state.status === 'done' && !state.error && state.results.length === 0 && <p className="text-sm text-muted">No restaurants found. Try a broader area.</p>}
      {state.results.length > 0 && (
        <>
          <ul className="divide-y divide-border">
            {state.results.map((r) => {
              const isSaved = saved.some((s) => s.id === r.id);
              return (
                <li key={r.id} className="flex items-start gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <a href={r.mapsUrl} target="_blank" rel="noopener noreferrer" className="font-semibold hover:underline">
                      {r.name}
                    </a>
                    <p className="text-xs text-muted">{r.address}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs">
                      {r.rating !== undefined && (
                        <span className="inline-flex items-center gap-0.5 font-medium">
                          <Star className="size-3 fill-current text-amber-500" aria-hidden /> {r.rating.toFixed(1)}
                          <span className="font-normal text-muted">({r.ratingCount?.toLocaleString('en-IN') ?? 0} Google reviews)</span>
                        </span>
                      )}
                      {r.priceLevel !== undefined && <span className="text-muted">{'₹'.repeat(r.priceLevel)}</span>}
                      {r.openNow !== undefined && <span className={r.openNow ? 'text-success' : 'text-muted'}>{r.openNow ? 'Open now' : 'Closed now'}</span>}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-pressed={isSaved}
                    aria-label={isSaved ? `Remove ${r.name} from favourites` : `Save ${r.name} to favourites`}
                    onClick={() => toggleRestaurant({ id: r.id, name: r.name, address: r.address, mapsUrl: r.mapsUrl })}
                  >
                    <Heart className={cn(isSaved && 'fill-current text-accent')} />
                  </Button>
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-subtle">Results, ratings and opening hours from Google Maps. Check the delivery app for whether they deliver to you.</p>
        </>
      )}
    </Card>
  );
}
