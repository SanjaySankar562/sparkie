import { useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '@/services/api/client';
import { CURATED_TITLES, filterCurated } from '@/services/streaming/curated';
import { providerMatches, regionConfig } from '@/services/streaming/regions';
import type { DiscoverResponse, ProviderOffer, WatchTitle } from '@/services/streaming/types';
import type { WatchPrefs } from '@/services/storage/store';

const providerCache = new Map<string, Promise<ProviderOffer[]>>();

function loadProviders(region: string): Promise<ProviderOffer[]> {
  let p = providerCache.get(region);
  if (!p) {
    p = api<{ providers: ProviderOffer[] }>(`/api/watch/providers?region=${region}`).then((r) => r.providers);
    p.catch(() => providerCache.delete(region));
    providerCache.set(region, p);
  }
  return p;
}

export type PoolState =
  | { status: 'loading' }
  | { status: 'ready'; titles: WatchTitle[]; skipped: DiscoverResponse['skipped']; page: number; pages: number }
  | { status: 'error'; message: string };

/**
 * Titles for the wheel. Live mode asks TMDB (only titles streaming on the chosen services in
 * the chosen country); curated mode filters the bundled list, whose availability is unverified.
 */
export function useWatchPool(live: boolean, prefs: WatchPrefs, region: string, excludedGenres: readonly string[]) {
  const { platforms, ...filters } = prefs;
  const [providerIds, setProviderIds] = useState<number[] | null>(null);
  const [providerError, setProviderError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [state, setState] = useState<PoolState>({ status: 'loading' });

  // Map our platform ids to TMDB provider ids for this country.
  const platformKey = platforms.join(',');
  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    setProviderIds(null);
    setProviderError(null);
    const cfg = regionConfig(region);
    const wanted = platforms.length ? cfg.platforms.filter((p) => platforms.includes(p.id)) : cfg.platforms;
    loadProviders(region)
      .then((providers) => {
        if (!cancelled) setProviderIds(providers.filter((pr) => wanted.some((w) => providerMatches(w, pr.name))).map((pr) => pr.id));
      })
      .catch((e: unknown) => !cancelled && setProviderError(e instanceof ApiError ? e.message : 'Couldn’t load streaming services.'));
    return () => {
      cancelled = true;
    };
  }, [live, region, platformKey]);

  const filterKey = JSON.stringify(filters);
  const excludedKey = excludedGenres.join(',');
  useEffect(() => setPage(1), [filterKey, region, platformKey]);

  useEffect(() => {
    if (!live) return;
    if (providerError) {
      setState({ status: 'error', message: providerError });
      return;
    }
    if (providerIds === null) {
      setState({ status: 'loading' });
      return;
    }
    if (providerIds.length === 0) {
      setState({ status: 'ready', titles: [], skipped: [], page, pages: 1 });
      return;
    }
    const ctrl = new AbortController();
    setState({ status: 'loading' });
    const timer = setTimeout(() => {
      api<DiscoverResponse>('/api/watch/discover', { method: 'POST', body: { filters, region, providerIds, page }, signal: ctrl.signal })
        .then((r) => setState({ status: 'ready', titles: r.results.filter((t) => !t.genres.some((g) => excludedGenres.includes(g))), skipped: r.skipped, page, pages: r.pages }))
        .catch((e: unknown) => {
          if (!ctrl.signal.aborted) setState({ status: 'error', message: e instanceof ApiError ? e.message : 'Couldn’t load titles.' });
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [live, filterKey, region, providerIds, providerError, page, excludedKey]);

  const curated = useMemo<WatchTitle[]>(
    () =>
      live
        ? []
        : filterCurated(CURATED_TITLES, filters, excludedGenres).map((c) => ({
            id: c.id,
            source: 'curated',
            media: c.media,
            title: c.title,
            year: c.year,
            overview: c.description,
            poster: null,
            genres: [...c.genres],
            language: c.language,
          })),
    [live, filterKey, excludedKey],
  );

  const result: PoolState = live ? state : { status: 'ready', titles: curated, skipped: [], page: 1, pages: 1 };
  return {
    state: result,
    noProviders: live && providerIds !== null && providerIds.length === 0,
    /** Load a different page of results (live mode); wraps around after the last page, at most 5. */
    nextPage: () => setPage((p) => (p >= Math.min(5, result.status === 'ready' ? result.pages : 1) ? 1 : p + 1)),
  };
}
