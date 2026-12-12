import { api, ApiError } from '@/services/api/client';
import { useStore, type WatchlistItem } from '@/services/storage/store';
import type { WatchDetails, WatchTitle } from './types';

const DAY = 24 * 60 * 60 * 1000;
/** TMDB's terms let apps keep its data for at most 6 months, so refresh a month before that. */
export const REFRESH_AFTER = 150 * DAY;
export const KEEP_LIMIT = 182 * DAY;
/** Stay well under the server's 120 requests a minute; the rest wait for the next start. */
const PER_RUN = 20;

const age = (w: WatchlistItem, now: number) => now - (w.fetchedAt ?? w.addedAt);

/** Only what the watchlist shows: the details page fetches the rest live. */
function toTitle(d: WatchDetails): WatchTitle {
  const { id, source, tmdbId, media, title, year, overview, poster, genres, language, rating } = d;
  return { id, source, tmdbId, media, title, year, overview, poster, genres, language, rating };
}

/** Keeps the name and year so the list still says what was saved; drops the rest of TMDB's data. */
function strip(t: WatchTitle): WatchTitle {
  return { id: t.id, source: t.source, tmdbId: t.tmdbId, media: t.media, title: t.title, year: t.year, overview: '', genres: [] };
}

/** Re-fetch saved TMDB titles before they turn 6 months old; past that, drop what can't be refreshed. */
export async function refreshWatchlist(now = Date.now()): Promise<void> {
  const { watchlist, settings, setWatchTitle } = useStore.getState();
  const stale = watchlist
    .filter((w) => w.title.source === 'tmdb' && w.title.tmdbId && age(w, now) > REFRESH_AFTER)
    .sort((a, b) => age(b, now) - age(a, now)) // oldest first, so those past the limit are never left behind
    .slice(0, PER_RUN);
  for (const w of stale) {
    try {
      const d = await api<WatchDetails>(`/api/watch/title/${w.title.media}/${w.title.tmdbId}?region=${settings.region}&links=0`);
      setWatchTitle(toTitle(d), now);
    } catch (err) {
      // Offline, busy or a passing outage: try again next time, keep what's there.
      // 503 is not passing: it's what the server says when it has no TMDB key.
      if (err instanceof ApiError && (err.status === 0 || err.status === 429 || (err.status >= 500 && err.status !== 503))) return;
      // Stamped now, so a stripped title waits like a fresh one instead of blocking the rest every start.
      if (age(w, now) > KEEP_LIMIT) setWatchTitle(strip(w.title), now);
    }
  }
}
