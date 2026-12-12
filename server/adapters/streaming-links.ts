// Direct links to a title on each streaming service, from the Streaming Availability API
// (Movie of the Night). TMDB says *where* a title streams but not the link to it; this fills that
// gap for the one title the user picked. Requires STREAMING_AVAILABILITY_API_KEY.
import type { MediaType } from '../../src/services/streaming/discover.ts';
import type { WatchLink } from '../../src/services/streaming/types.ts';
import { PublicError } from '../errors.ts';

const API = 'https://api.movieofthenight.com/v4';
// The free plan is 1,000 requests a month, so a title's links are kept for a while.
const CACHE_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX = 1000;

export interface LinksAdapter {
  links(media: MediaType, tmdbId: number, region: string): Promise<WatchLink[]>;
}

interface RawOption {
  service?: { name?: string };
  type?: string;
  link?: string;
}

export function createStreamingLinks(apiKey: string, fetchImpl: typeof fetch = fetch): LinksAdapter {
  const cache = new Map<string, { at: number; links: WatchLink[] }>();

  return {
    async links(media, tmdbId, region) {
      const key = `${media}/${tmdbId}/${region}`;
      const hit = cache.get(key);
      if (hit && Date.now() - hit.at < CACHE_MS) return hit.links;

      const country = region.toLowerCase();
      const params = new URLSearchParams({ country, series_granularity: 'show' });
      let res: Response;
      try {
        res = await fetchImpl(`${API}/shows/${media}/${tmdbId}?${params}`, { headers: { 'X-API-Key': apiKey }, signal: AbortSignal.timeout(8_000) });
      } catch {
        throw new PublicError(504, 'links_unavailable', 'The streaming-links service didn’t respond.');
      }
      if (res.status === 404) return remember(key, []); // the service doesn't know this title
      if (!res.ok) throw new PublicError(502, 'links_unavailable', `The streaming-links service answered ${res.status}.`);
      const data = (await res.json()) as { streamingOptions?: Record<string, RawOption[]> };

      // Only what a subscriber can play: rentals, purchases and add-on channels cost extra.
      const links: WatchLink[] = [];
      for (const o of data.streamingOptions?.[country] ?? []) {
        if ((o.type === 'subscription' || o.type === 'free') && o.service?.name && o.link?.startsWith('https://')) {
          if (!links.some((l) => l.service === o.service!.name)) links.push({ service: o.service.name, url: o.link });
        }
      }
      return remember(key, links);
    },
  };

  function remember(key: string, links: WatchLink[]): WatchLink[] {
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!); // drop the oldest
    cache.set(key, { at: Date.now(), links });
    return links;
  }
}
