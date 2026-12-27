import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Search } from 'lucide-react';
import { SEARCH_LIMIT, searchDishes } from '@/services/search/search';
import { useHealth } from '@/hooks/useHealth';
import { Input, Notice, SkeletonList } from '@/components/ui/primitives';
import { VoiceButton } from '@/components/shared/VoiceButton';
import { useMealSearch, useTitleSearch } from './useTitleSearch';

export default function SearchPage() {
  // The query lives in the address, so Back from a recipe or title returns to the same results.
  // The box keeps its own text: the address updates a moment later, and fast typing would lose letters.
  const [params, setParams] = useSearchParams();
  const [query, setText] = useState(() => params.get('q') ?? '');
  const setQuery = (q: string) => {
    setText(q);
    setParams(q ? { q } : {}, { replace: true });
  };
  const hits = useMemo(() => searchDishes(query), [query]);
  const live = useHealth()?.movies === true;
  const titles = useTitleSearch(query, live);
  // TheMealDB only when Sparkie's own dishes have nothing for it.
  const meals = useMealSearch(query, hits.length === 0);

  return (
    <div className="w-full max-w-2xl space-y-4 px-4 pt-5 md:px-8 md:pt-8">
      <title>Search · Sparkie</title>
      <h1 className="text-3xl font-bold md:text-4xl">Search</h1>
      <div className="flex gap-2">
        {/* Search expand: the header's search icon unrolls into this box (view transition names, index.css). */}
        <div className="relative flex-1 [view-transition-name:search-field]">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted [view-transition-name:search-icon]" />
          <Input
            className="pl-9"
            type="search"
            autoFocus
            aria-label={live ? 'Search dishes, films and series' : 'Search dishes'}
            placeholder={live ? 'Dish, ingredient, cuisine or film' : 'Dish, ingredient or cuisine'}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <VoiceButton label="Search by voice" onText={setQuery} />
      </div>
      {query.trim() && (
        <section className="space-y-2">
          {live && <h2 className="text-sm font-semibold">Dishes</h2>}
          <p role="status" className="text-sm text-muted">
            {hits.length ? `${hits.length === SEARCH_LIMIT ? `Top ${SEARCH_LIMIT}` : hits.length} ${hits.length === 1 ? 'match' : 'matches'}` : 'No dishes match that. Try fewer or different words.'}
          </p>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-surface empty:hidden">
            {hits.map((h) => (
              <li key={`${h.kind}:${h.id}`}>
                <Link to={h.to} className="flex items-center gap-3 p-3 hover:bg-surface-2">
                  <span className="text-2xl" aria-hidden>
                    {h.emoji}
                  </span>
                  <span className="min-w-0 flex-1 font-semibold">{h.name}</span>
                  <span className="text-xs text-muted">{h.kind === 'cook' ? 'Cook it' : 'Order it'}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {meals.status !== 'idle' && (
        <section className="space-y-2" aria-live="polite">
          <h2 className="text-sm font-semibold">More recipes, from TheMealDB</h2>
          {meals.status === 'loading' && <SkeletonList label="Searching more recipes" />}
          {meals.status === 'error' && <Notice tone="warning">{meals.message}</Notice>}
          {meals.status === 'done' && meals.results.length === 0 && <p className="text-sm text-muted">No recipes there either.</p>}
          {meals.status === 'done' && meals.results.length > 0 && (
            <ul className="reveal divide-y divide-border rounded-2xl border border-border bg-surface">
              {meals.results.map((m) => (
                <li key={m.id}>
                  <Link to={`/cook/meal/${m.id}`} className="flex items-center gap-3 p-3 hover:bg-surface-2">
                    <span className="text-2xl" aria-hidden>
                      🍲
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{m.name}</span>
                      <span className="block text-xs text-muted">{[m.area, m.category].filter(Boolean).join(' · ')}</span>
                    </span>
                    <span className="text-xs text-muted">Cook it</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {live && titles.status !== 'idle' && (
        <section className="space-y-2" aria-live="polite">
          <h2 className="text-sm font-semibold">Films and series</h2>
          {titles.status === 'loading' && <SkeletonList label="Searching films and series" />}
          {titles.status === 'error' && <Notice tone="warning">{titles.message}</Notice>}
          {titles.status === 'done' && titles.results.length === 0 && <p className="text-sm text-muted">No films or series match that.</p>}
          {titles.status === 'done' && titles.results.length > 0 && (
            <ul className="reveal divide-y divide-border rounded-2xl border border-border bg-surface">
              {titles.results.map((t) => (
                <li key={t.id}>
                  <Link to="/watch" state={{ title: t }} className="flex items-center gap-3 p-3 hover:bg-surface-2">
                    <span className="text-2xl" aria-hidden>
                      {t.media === 'tv' ? '📺' : '🎬'}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{t.title}</span>
                      <span className="block text-xs text-muted">
                        {t.media === 'tv' ? 'Series' : 'Film'}
                        {t.year ? ` · ${t.year}` : ''}
                      </span>
                    </span>
                    <span className="text-xs text-muted">Watch it</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
