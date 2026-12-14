import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api, ApiError } from '@/services/api/client';
import { SEARCH_LIMIT, searchDishes } from '@/services/search/search';
import type { WatchTitle } from '@/services/streaming/types';
import { useStore } from '@/services/storage/store';
import { useHealth } from '@/hooks/useHealth';
import { Input, Notice, Spinner } from '@/components/ui/primitives';
import { VoiceButton } from '@/components/shared/VoiceButton';

const MIN_TITLE_QUERY = 2; // the server's minimum
const TITLE_DEBOUNCE_MS = 400;

type TitleState = { status: 'idle' | 'loading' } | { status: 'done'; titles: WatchTitle[] } | { status: 'error'; message: string };

/** Films and series by name from TMDB, through the server. Off when the server has no TMDB key. */
function useTitleSearch(query: string, live: boolean): TitleState {
  const [state, setState] = useState<TitleState>({ status: 'idle' });
  const excludedGenres = useStore((s) => s.exclusions.genres);
  const q = query.trim();

  useEffect(() => {
    if (!live || q.length < MIN_TITLE_QUERY) {
      setState({ status: 'idle' });
      return;
    }
    const ctrl = new AbortController();
    setState({ status: 'loading' });
    const timer = setTimeout(() => {
      api<{ results: WatchTitle[] }>(`/api/watch/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => setState({ status: 'done', titles: r.results.filter((t) => !t.genres.some((g) => excludedGenres.includes(g))) }))
        .catch((e: unknown) => {
          if (!ctrl.signal.aborted) setState({ status: 'error', message: e instanceof ApiError ? e.message : 'Couldn’t search films and series.' });
        });
    }, TITLE_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [live, q, excludedGenres]);

  return state;
}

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

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-5">
      <h1 className="font-display text-2xl font-bold tracking-tight">Search</h1>
      <div className="flex gap-2">
        <Input
          type="search"
          autoFocus
          aria-label={live ? 'Search dishes, films and series' : 'Search dishes'}
          placeholder={live ? 'A dish, an ingredient, a cuisine or a film' : 'A dish, an ingredient or a cuisine (e.g. paneer, millet, kerala)'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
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
      {live && titles.status !== 'idle' && (
        <section className="space-y-2" aria-live="polite">
          <h2 className="text-sm font-semibold">Films and series</h2>
          {titles.status === 'loading' && <Spinner label="Searching films and series" />}
          {titles.status === 'error' && <Notice tone="warning">{titles.message}</Notice>}
          {titles.status === 'done' && titles.titles.length === 0 && <p className="text-sm text-muted">No films or series match that.</p>}
          {titles.status === 'done' && titles.titles.length > 0 && (
            <ul className="divide-y divide-border rounded-2xl border border-border bg-surface">
              {titles.titles.map((t) => (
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
