import { useMemo } from 'react';
import { useApiSearch, type SearchState } from '@/hooks/useApiSearch';
import type { MealSummary } from '@/services/meals/types';
import type { WatchTitle } from '@/services/streaming/types';
import { useStore } from '@/services/storage/store';

const MIN_QUERY = 2; // the server's minimum

const searchPath = (base: string, query: string, on = true) => {
  const q = query.trim();
  return on && q.length >= MIN_QUERY ? `${base}?q=${encodeURIComponent(q)}` : null;
};

/** Films and series by name from TMDB, through the server. Off when the server has no TMDB key. */
export function useTitleSearch(query: string, live: boolean): SearchState<WatchTitle> {
  const state = useApiSearch<WatchTitle>(searchPath('/api/watch/search', query, live), 'Couldn’t search films and series.');
  const excludedGenres = useStore((s) => s.exclusions.genres);
  return useMemo(
    () => (state.status === 'done' ? { ...state, results: state.results.filter((t) => !t.genres.some((g) => excludedGenres.includes(g))) } : state),
    [state, excludedGenres],
  );
}

/** Recipes by name from TheMealDB, through the server. Pass on=false to skip searching. */
export function useMealSearch(query: string, on: boolean): SearchState<MealSummary> {
  return useApiSearch<MealSummary>(searchPath('/api/meals/search', query, on), 'Couldn’t search more recipes.');
}
