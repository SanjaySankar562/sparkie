// TMDB adapter: titles, genres, TMDB user scores, and per-country streaming availability
// (TMDB's watch-provider data comes from JustWatch). Requires TMDB_READ_TOKEN or TMDB_API_KEY.
import { buildDiscoverParams, mediaTypesFor, type MediaType, type WatchFilters } from '../../src/services/streaming/discover.ts';
import { genresFromTmdb } from '../../src/services/streaming/genres.ts';
import type { DiscoverResponse, ProviderOffer, WatchAvailability, WatchDetails, WatchTitle } from '../../src/services/streaming/types.ts';
import { PublicError } from '../errors.ts';

const API = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p';

export interface TmdbAdapter {
  providers(region: string): Promise<ProviderOffer[]>;
  discover(filters: WatchFilters, opts: { region: string; providerIds: number[]; certifications?: string; page: number }): Promise<DiscoverResponse>;
  details(media: MediaType, id: number, region: string): Promise<WatchDetails>;
  /** Movies and series whose title matches the query, most popular first. */
  search(query: string): Promise<WatchTitle[]>;
}

interface RawTitle {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
  genres?: { id: number }[];
  original_language?: string;
  vote_average?: number;
  vote_count?: number;
}

interface RawProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
}

type RawRegionProviders = Partial<Record<'flatrate' | 'free' | 'ads' | 'rent' | 'buy', RawProvider[]>> & { link?: string };

export function createTmdb(auth: { readToken?: string; apiKey?: string }, fetchImpl: typeof fetch = fetch): TmdbAdapter {
  async function get<T>(path: string, params: URLSearchParams = new URLSearchParams()): Promise<T> {
    if (!auth.readToken && auth.apiKey) params.set('api_key', auth.apiKey);
    const send = () =>
      fetchImpl(`${API}${path}?${params}`, {
        headers: { accept: 'application/json', ...(auth.readToken ? { authorization: `Bearer ${auth.readToken}` } : {}) },
        signal: AbortSignal.timeout(10_000),
      });
    let res: Response;
    try {
      // Some networks (seen on Indian ISPs) cut connections to TMDB now and then; one quick retry
      // usually gets through. A timeout isn't retried: the user has already waited 10 seconds.
      res = await send().catch((err: unknown) => {
        if (err instanceof Error && err.name === 'TimeoutError') throw err;
        return send();
      });
    } catch {
      throw new PublicError(504, 'movies_unavailable', 'The movie database didn’t respond. Try again.');
    }
    if (res.status === 404) throw new PublicError(404, 'not_found', 'That title wasn’t found.');
    if (res.status === 401) throw new PublicError(503, 'movies_auth', 'The movie database key on this server is invalid.');
    if (res.status === 429) throw new PublicError(429, 'movies_busy', 'The movie database is busy. Try again in a moment.');
    if (!res.ok) throw new PublicError(502, 'movies_unavailable', 'The movie database is unavailable right now.');
    return (await res.json()) as T;
  }

  const poster = (p?: string | null, size = 'w500') => (p ? `${IMG}/${size}${p}` : null);
  const offers = (list?: RawProvider[]): ProviderOffer[] => (list ?? []).map((p) => ({ id: p.provider_id, name: p.provider_name, logo: p.logo_path ? `${IMG}/w92${p.logo_path}` : null }));

  function toTitle(raw: RawTitle, media: MediaType): WatchTitle {
    const date = media === 'movie' ? raw.release_date : raw.first_air_date;
    const year = date ? Number(date.slice(0, 4)) : undefined;
    const genreIds = raw.genre_ids ?? raw.genres?.map((g) => g.id) ?? [];
    return {
      id: `tmdb:${media}:${raw.id}`,
      source: 'tmdb',
      tmdbId: raw.id,
      media,
      title: (media === 'movie' ? raw.title : raw.name) ?? 'Untitled',
      year: year || undefined,
      overview: raw.overview ?? '',
      poster: poster(raw.poster_path),
      genres: genresFromTmdb(genreIds, media),
      language: raw.original_language,
      rating: raw.vote_count ? { value: Math.round((raw.vote_average ?? 0) * 10) / 10, count: raw.vote_count, source: 'TMDB' } : undefined,
    };
  }

  return {
    async providers(region) {
      const params = new URLSearchParams({ watch_region: region, language: 'en-US' });
      const [movie, tv] = await Promise.all([
        get<{ results: RawProvider[] }>('/watch/providers/movie', params),
        get<{ results: RawProvider[] }>('/watch/providers/tv', new URLSearchParams(params)),
      ]);
      const seen = new Map<number, ProviderOffer>();
      for (const p of offers([...movie.results, ...tv.results])) seen.set(p.id, p);
      return [...seen.values()];
    },

    async discover(filters, opts) {
      const skipped: DiscoverResponse['skipped'] = [];
      const jobs: Promise<{ titles: WatchTitle[]; pages: number }>[] = [];
      for (const media of mediaTypesFor(filters.type)) {
        const params = buildDiscoverParams(media, filters, opts);
        if (!params) {
          skipped.push({ media, reason: media === 'tv' && filters.age !== 'any' ? 'Series can’t be filtered by age rating.' : 'These filters don’t apply to ' + (media === 'tv' ? 'series' : 'movies') + '.' });
          continue;
        }
        jobs.push(
          get<{ results: RawTitle[]; total_pages?: number }>(`/discover/${media}`, params).then((r) => ({
            titles: r.results.map((t) => toTitle(t, media)),
            pages: r.total_pages ?? 1,
          })),
        );
      }
      const done = await Promise.all(jobs);
      const lists = done.map((d) => d.titles);
      // Interleave movies and series so neither dominates the wheel.
      const results: WatchTitle[] = [];
      for (let i = 0; i < Math.max(0, ...lists.map((l) => l.length)); i++) for (const l of lists) if (l[i]) results.push(l[i]!);
      return { results: results.filter((t) => t.overview || t.poster), skipped, pages: Math.max(0, ...done.map((d) => d.pages)) };
    },

    async search(query) {
      const find = async (q: string) => {
        const r = await get<{ results: RawTitle[] }>('/search/multi', new URLSearchParams({ query: q, include_adult: 'false', language: 'en-US', page: '1' }));
        return r.results
          .filter((t): t is RawTitle & { media_type: MediaType } => t.media_type === 'movie' || t.media_type === 'tv')
          .map((t) => toTitle(t, t.media_type))
          .filter((t) => t.overview || t.poster);
      };
      // TMDB reads a year as part of the name ("scene 2026" finds nothing), so also search the name
      // alone and put that year's titles first. The full text still runs, for names like "Blade Runner 2049".
      const m = /^(.+?)\s+((?:19|20)\d\d)$/.exec(query);
      if (!m) return find(query);
      const [full, named] = await Promise.all([find(query), find(m[1]!)]);
      const ofYear = named.filter((t) => t.year === Number(m[2]));
      return [...new Map([...ofYear, ...full].map((t) => [t.id, t])).values()];
    },

    async details(media, id, region) {
      const append = media === 'movie' ? 'watch/providers,release_dates' : 'watch/providers,content_ratings,external_ids';
      const raw = await get<
        RawTitle & {
          runtime?: number;
          episode_run_time?: number[];
          number_of_seasons?: number;
          number_of_episodes?: number;
          origin_country?: string[];
          production_countries?: { iso_3166_1: string }[];
          imdb_id?: string | null;
          external_ids?: { imdb_id?: string | null };
          'watch/providers'?: { results?: Record<string, RawRegionProviders> };
          release_dates?: { results?: { iso_3166_1: string; release_dates: { certification: string }[] }[] };
          content_ratings?: { results?: { iso_3166_1: string; rating: string }[] };
        }
      >(`/${media}/${id}`, new URLSearchParams({ append_to_response: append, language: 'en-US' }));

      const regional = raw['watch/providers']?.results?.[region];
      const availability: WatchAvailability = {
        region,
        link: regional?.link ?? null,
        flatrate: offers(regional?.flatrate),
        free: offers(regional?.free),
        ads: offers(regional?.ads),
        rent: offers(regional?.rent),
        buy: offers(regional?.buy),
      };
      const certification =
        media === 'movie'
          ? raw.release_dates?.results?.find((r) => r.iso_3166_1 === region)?.release_dates.find((d) => d.certification)?.certification
          : raw.content_ratings?.results?.find((r) => r.iso_3166_1 === region)?.rating;

      return {
        ...toTitle(raw, media),
        backdrop: poster(raw.backdrop_path, 'w780'),
        originCountry: raw.origin_country ?? raw.production_countries?.map((c) => c.iso_3166_1) ?? [],
        runtime: media === 'movie' ? raw.runtime || undefined : undefined,
        seasons: raw.number_of_seasons,
        episodes: raw.number_of_episodes,
        episodeRuntime: raw.episode_run_time?.[0],
        certification: certification || undefined,
        imdbId: (media === 'movie' ? raw.imdb_id : raw.external_ids?.imdb_id) ?? undefined,
        availability,
      };
    },
  };
}
