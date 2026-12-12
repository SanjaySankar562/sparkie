// Watch filters and the TMDB discover query they turn into.
// Shared by the app and the API server: only relative imports with explicit .ts extensions.
import { effectiveGenres, tmdbGenreIds } from './genres.ts';

export const CONTENT_TYPES = ['any', 'movie', 'tv', 'anime', 'documentary'] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export const RUNTIMES = ['any', 'short', 'medium', 'long'] as const;
export type Runtime = (typeof RUNTIMES)[number];

export const AGE_LIMITS = ['any', 'kids', 'teens'] as const;
export type AgeLimit = (typeof AGE_LIMITS)[number];

export type MediaType = 'movie' | 'tv';

export interface WatchFilters {
  type: ContentType;
  genres: string[];
  mood: string | null;
  /** ISO 639-1 original language, e.g. "hi". */
  language: string | null;
  /** ISO 3166-1 country of origin, e.g. "IN". */
  originCountry: string | null;
  yearFrom: number | null;
  yearTo: number | null;
  /** Minimum TMDB user score (0–10). */
  minRating: number | null;
  runtime: Runtime;
  age: AgeLimit;
}

export const DEFAULT_WATCH_FILTERS: WatchFilters = {
  type: 'any',
  genres: [],
  mood: null,
  language: null,
  originCountry: null,
  yearFrom: null,
  yearTo: null,
  minRating: null,
  runtime: 'any',
  age: 'any',
};

/** Runtime buckets in minutes: per movie, or per episode for series. [min, max]. */
export const RUNTIME_RANGES: Record<MediaType, Record<Exclude<Runtime, 'any'>, [number | null, number | null]>> = {
  movie: { short: [null, 100], medium: [100, 140], long: [140, null] },
  tv: { short: [null, 30], medium: [30, 60], long: [60, null] },
};

export function mediaTypesFor(type: ContentType): MediaType[] {
  if (type === 'movie') return ['movie'];
  if (type === 'tv') return ['tv'];
  return ['movie', 'tv'];
}

/** Genre and mood are ignored for anime and documentaries (their genre is fixed). */
export function usesGenreFilters(type: ContentType): boolean {
  return type !== 'anime' && type !== 'documentary';
}

export interface DiscoverOptions {
  region: string;
  /** TMDB provider ids to restrict to (OR). */
  providerIds: number[];
  /** Pipe-separated TMDB certifications for the age filter, if any. */
  certifications?: string;
  page: number;
}

/**
 * Build TMDB /discover query params, or null when this media type can't satisfy the filters
 * (e.g. Horror for series — TMDB has no such TV genre).
 */
export function buildDiscoverParams(media: MediaType, f: WatchFilters, opts: DiscoverOptions): URLSearchParams | null {
  const p = new URLSearchParams({
    include_adult: 'false',
    language: 'en-US',
    sort_by: 'popularity.desc',
    page: String(opts.page),
  });

  if (f.type === 'anime') {
    if (f.language && f.language !== 'ja') return null;
    p.set('with_genres', '16');
    p.set('with_original_language', 'ja');
  } else if (f.type === 'documentary') {
    p.set('with_genres', '99');
  } else {
    const wanted = effectiveGenres(f.genres, f.mood);
    if (wanted.length) {
      const ids = tmdbGenreIds(wanted, media);
      if (ids.length === 0) return null;
      p.set('with_genres', ids.join('|'));
    }
  }
  if (f.language && f.type !== 'anime') p.set('with_original_language', f.language);
  if (f.originCountry) p.set('with_origin_country', f.originCountry);

  const dateKey = media === 'movie' ? 'primary_release_date' : 'first_air_date';
  if (f.yearFrom !== null) p.set(`${dateKey}.gte`, `${f.yearFrom}-01-01`);
  if (f.yearTo !== null) p.set(`${dateKey}.lte`, `${f.yearTo}-12-31`);

  // A rating only means something with enough votes. Without a rating filter there's no vote
  // floor: regional films (e.g. Marathi) often have under 10 votes and would vanish.
  if (f.minRating !== null) {
    p.set('vote_average.gte', String(f.minRating));
    p.set('vote_count.gte', '50');
  }

  if (f.runtime !== 'any') {
    const [lo, hi] = RUNTIME_RANGES[media][f.runtime];
    if (lo !== null) p.set('with_runtime.gte', String(lo));
    if (hi !== null) p.set('with_runtime.lte', String(hi));
  }

  if (f.age !== 'any') {
    if (media === 'tv') return null; // TMDB can't filter series by age rating
    if (opts.certifications) {
      p.set('certification_country', opts.region);
      p.set('certification', opts.certifications);
    }
  }

  p.set('watch_region', opts.region);
  if (opts.providerIds.length) {
    p.set('with_watch_providers', opts.providerIds.join('|'));
    p.set('with_watch_monetization_types', 'flatrate|free|ads');
  }
  return p;
}

export function countActiveWatchFilters(f: WatchFilters): number {
  let n = f.genres.length;
  if (f.type !== 'any') n++;
  if (f.mood) n++;
  if (f.language) n++;
  if (f.originCountry) n++;
  if (f.yearFrom !== null || f.yearTo !== null) n++;
  if (f.minRating !== null) n++;
  if (f.runtime !== 'any') n++;
  if (f.age !== 'any') n++;
  return n;
}
