import { useEffect, useState } from 'react';
import { api, ApiError } from '@/services/api/client';

const DEBOUNCE_MS = 400;

export type SearchState<T> = { status: 'idle' | 'loading' } | { status: 'done'; results: T[] } | { status: 'error'; message: string };

/**
 * Asks one of the server's search endpoints (they answer `{ results }`) once typing pauses.
 * A null path means don't search. `failed` is shown when the error has no message of its own.
 */
export function useApiSearch<T>(path: string | null, failed: string): SearchState<T> {
  const [state, setState] = useState<SearchState<T>>({ status: 'idle' });

  useEffect(() => {
    if (!path) {
      setState({ status: 'idle' });
      return;
    }
    const ctrl = new AbortController();
    setState({ status: 'loading' });
    const timer = setTimeout(() => {
      api<{ results: T[] }>(path, { signal: ctrl.signal })
        .then((r) => setState({ status: 'done', results: r.results }))
        .catch((e: unknown) => {
          if (!ctrl.signal.aborted) setState({ status: 'error', message: e instanceof ApiError ? e.message : failed });
        });
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [path, failed]);

  return state;
}
