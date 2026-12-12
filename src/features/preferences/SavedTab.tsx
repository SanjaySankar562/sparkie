import { Link } from 'react-router';
import { Eye, EyeOff, ExternalLink, Heart, Trash2 } from 'lucide-react';
import { getRecipe } from '@/services/recipes/catalog';
import { getOrderItem } from '@/services/restaurants/order-catalog';
import { justWatchSearchUrl, regionConfig } from '@/services/streaming/regions';
import { useStore, type FavoriteRestaurant } from '@/services/storage/store';
import { Button } from '@/components/ui/button';
import { Badge, EmptyState, SectionTitle } from '@/components/ui/primitives';
import { Poster } from '@/features/watch/WatchResult';
import { cn } from '@/utils/cn';

// Google Maps opens the exact place from its id; the query is only a fallback.
const placeLabel = (r: FavoriteRestaurant) => (r.dish ? `${r.dish} place` : 'Saved place');
const placeUrl = (r: FavoriteRestaurant) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.dish || 'restaurant')}&query_place_id=${encodeURIComponent(r.id)}`;

export function SavedTab() {
  const favorites = useStore((s) => s.favorites);
  const toggleRecipe = useStore((s) => s.toggleFavoriteRecipe);
  const toggleOrder = useStore((s) => s.toggleFavoriteOrder);
  const restaurants = useStore((s) => s.restaurants);
  const toggleRestaurant = useStore((s) => s.toggleRestaurant);
  const watchlist = useStore((s) => s.watchlist);
  const toggleWatchlist = useStore((s) => s.toggleWatchlist);
  const setWatched = useStore((s) => s.setWatched);
  const people = useStore((s) => s.cookFilters.people);
  const region = regionConfig(useStore((s) => s.settings.region));

  const recipes = favorites.recipes.map(getRecipe).filter((r) => !!r);
  const orders = favorites.orders.map(getOrderItem).filter((o) => !!o);
  const snacks = recipes.filter((r) => r.categories.includes('snacks'));
  const dishes = recipes.filter((r) => !r.categories.includes('snacks'));

  return (
    <div className="space-y-8">
      <section>
        <SectionTitle className="mb-3">Recipes</SectionTitle>
        {recipes.length === 0 ? (
          <EmptyState emoji="🍲" title="No saved recipes yet">
            Tap “Save” on a dish you like and it shows up here.
          </EmptyState>
        ) : (
          [
            ['Dishes', dishes],
            ['Snacks', snacks],
          ].map(([label, list]) =>
            (list as typeof recipes).length ? (
              <div key={label as string} className="mb-4">
                <p className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">{label as string}</p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {(list as typeof recipes).map((r) => (
                    <li key={r.id} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3">
                      <span className="text-2xl" aria-hidden>
                        {r.emoji}
                      </span>
                      <Link to={`/cook/recipe/${r.id}?people=${people}`} className="min-w-0 flex-1 font-semibold hover:underline">
                        {r.name}
                        <span className="block text-xs font-normal text-muted">{r.prepMin + r.cookMin} min</span>
                      </Link>
                      <Button variant="ghost" size="icon-sm" aria-label={`Remove ${r.name} from favourites`} onClick={() => toggleRecipe(r.id)}>
                        <Heart className="fill-current text-accent" />
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null,
          )
        )}
      </section>

      <section>
        <SectionTitle className="mb-3">Food to order</SectionTitle>
        {orders.length === 0 ? (
          <p className="text-sm text-muted">Saved food from the Order tab appears here.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {orders.map((o) => (
              <li key={o.id} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3">
                <span className="text-2xl" aria-hidden>
                  {o.emoji}
                </span>
                <span className="min-w-0 flex-1 font-semibold">{o.name}</span>
                <Button variant="ghost" size="icon-sm" aria-label={`Remove ${o.name} from favourites`} onClick={() => toggleOrder(o.id)}>
                  <Heart className="fill-current text-accent" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <SectionTitle className="mb-3">Restaurants</SectionTitle>
        {restaurants.length === 0 ? (
          <p className="text-sm text-muted">Restaurants you save from a restaurant search appear here.</p>
        ) : (
          <ul className="divide-y divide-border rounded-2xl border border-border bg-surface">
            {restaurants.map((r) => (
              <li key={r.id} className="flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <a href={placeUrl(r)} target="_blank" rel="noopener noreferrer" className="font-semibold hover:underline">
                    {placeLabel(r)} <ExternalLink className="inline size-3" aria-hidden />
                  </a>
                  <p className="text-xs text-muted">Opens in Google Maps · saved {new Date(r.addedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
                </div>
                <Button variant="ghost" size="icon-sm" aria-label={`Remove ${placeLabel(r)}`} onClick={() => toggleRestaurant(r)}>
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <SectionTitle className="mb-3">Watchlist</SectionTitle>
        {watchlist.length === 0 ? (
          <EmptyState emoji="🍿" title="Your watchlist is empty">
            Add movies and series from the Watch tab.
          </EmptyState>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {watchlist.map(({ title, watched }) => (
              <li key={title.id} className={cn('flex gap-3 rounded-2xl border border-border bg-surface p-3', watched && 'opacity-60')}>
                <Poster title={title} className="w-14 rounded-lg [&_span]:text-2xl" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{title.title}</p>
                  <p className="text-xs text-muted">
                    {[title.year, title.media === 'tv' ? 'Series' : 'Movie'].filter(Boolean).join(' · ')} {watched && <Badge variant="success">Watched</Badge>}
                  </p>
                  <a href={justWatchSearchUrl(region, title.title)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline">
                    Where to watch in {region.name} <ExternalLink className="size-3" aria-hidden />
                  </a>
                </div>
                <div className="flex flex-col gap-1">
                  <Button variant="ghost" size="icon-sm" aria-label={watched ? `Mark ${title.title} as not watched` : `Mark ${title.title} as watched`} onClick={() => setWatched(title.id, !watched)}>
                    {watched ? <EyeOff /> : <Eye />}
                  </Button>
                  <Button variant="ghost" size="icon-sm" aria-label={`Remove ${title.title} from watchlist`} onClick={() => toggleWatchlist(title)}>
                    <Trash2 />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
