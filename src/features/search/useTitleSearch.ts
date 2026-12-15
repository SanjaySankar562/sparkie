import { useEffect, useState } from 'react';
import { api, ApiError } from '@/services/api/client';
import type { WatchTitle } from '@/services/streaming/types';
import { useStore } from '@/services/storage/store';

const MIN_TITLE_QUERY = 2; // the server's minimum
const TITLE_DEBOUNCE_MS = 400;

export type TitleState = { status: 'idle' | 'loading' } | { status: 'done'; titles: WatchTitle[] } | { status: 'error'; message: string };

/** Films and series by name from TMDB, through the server. Off when the server has no TMDB key. */
export function useTitleSearch(query: string, live: boolean): TitleState {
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
