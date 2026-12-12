import { describe, expect, it } from 'vitest';
import { CURATED_TITLES, filterCurated, isAnime } from './curated';
import { DEFAULT_WATCH_FILTERS, buildDiscoverParams, type WatchFilters } from './discover';
import { effectiveGenres, genresFromTmdb, tmdbGenreIds } from './genres';
import { providerMatches, regionConfig, serviceSearchUrl } from './regions';

const f = (o: Partial<WatchFilters>): WatchFilters => ({ ...DEFAULT_WATCH_FILTERS, ...o });
const opts = { region: 'IN', providerIds: [8, 119], page: 1 };

describe('genres and moods', () => {
  it('adds mood genres to picked genres', () => {
    expect(effectiveGenres(['action'], 'funny').sort()).toEqual(['action', 'comedy']);
    expect(effectiveGenres([], null)).toEqual([]);
  });
  it('maps to TMDB ids per media type and back', () => {
    expect(tmdbGenreIds(['scifi', 'fantasy'], 'tv')).toEqual([10765]);
    expect(tmdbGenreIds(['horror'], 'tv')).toEqual([]);
    expect(genresFromTmdb([35, 18], 'movie').sort()).toEqual(['comedy', 'drama']);
  });
});

describe('buildDiscoverParams', () => {
  it('sets a vote floor only with a minimum rating, so little-rated regional films still show', () => {
    expect(buildDiscoverParams('movie', f({ language: 'mr' }), opts)!.has('vote_count.gte')).toBe(false);
    expect(buildDiscoverParams('movie', f({ minRating: 7 }), opts)!.get('vote_count.gte')).toBe('50');
  });

  it('builds a movie query with genres, language, years, rating, runtime and providers', () => {
    const p = buildDiscoverParams('movie', f({ genres: ['comedy'], language: 'ta', yearFrom: 2015, yearTo: 2020, minRating: 7, runtime: 'short' }), opts)!;
    expect(p.get('with_genres')).toBe('35');
    expect(p.get('with_original_language')).toBe('ta');
    expect(p.get('primary_release_date.gte')).toBe('2015-01-01');
    expect(p.get('primary_release_date.lte')).toBe('2020-12-31');
    expect(p.get('vote_average.gte')).toBe('7');
    expect(p.get('with_runtime.lte')).toBe('100');
    expect(p.get('with_watch_providers')).toBe('8|119');
    expect(p.get('watch_region')).toBe('IN');
    expect(p.get('include_adult')).toBe('false');
  });

  it('uses first-air dates for series', () => {
    const p = buildDiscoverParams('tv', f({ yearFrom: 2020 }), opts)!;
    expect(p.get('first_air_date.gte')).toBe('2020-01-01');
  });

  it('skips series when the genre has no TV equivalent or an age limit is set', () => {
    expect(buildDiscoverParams('tv', f({ genres: ['horror'] }), opts)).toBeNull();
    expect(buildDiscoverParams('tv', f({ age: 'kids' }), opts)).toBeNull();
    expect(buildDiscoverParams('movie', f({ age: 'kids' }), { ...opts, certifications: 'U' })!.get('certification')).toBe('U');
  });

  it('treats anime as Japanese animation and ignores other genres', () => {
    const p = buildDiscoverParams('tv', f({ type: 'anime', genres: ['romance'] }), opts)!;
    expect(p.get('with_genres')).toBe('16');
    expect(p.get('with_original_language')).toBe('ja');
    expect(buildDiscoverParams('movie', f({ type: 'anime', language: 'hi' }), opts)).toBeNull();
  });
});

describe('regions', () => {
  it('matches TMDB provider names including ad tiers', () => {
    const india = regionConfig('IN');
    const netflix = india.platforms.find((p) => p.id === 'netflix')!;
    const prime = india.platforms.find((p) => p.id === 'prime-video')!;
    const hotstar = india.platforms.find((p) => p.id === 'jiohotstar')!;
    expect(providerMatches(netflix, 'Netflix')).toBe(true);
    expect(providerMatches(netflix, 'Netflix Standard with Ads')).toBe(true);
    expect(providerMatches(netflix, 'Netflix Kids')).toBe(false);
    expect(providerMatches(prime, 'Amazon Prime Video with Ads')).toBe(true);
    expect(providerMatches(hotstar, 'JioHotstar')).toBe(true);
    expect(providerMatches(prime, 'Amazon Video')).toBe(false);
  });
  it('falls back to India for unknown regions', () => {
    expect(regionConfig('XX').code).toBe('IN');
  });
});

describe('curated titles', () => {
  it('has unique ids and no ratings or availability fields', () => {
    const ids = CURATED_TITLES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of CURATED_TITLES) {
      expect(t).not.toHaveProperty('rating');
      expect(t).not.toHaveProperty('providers');
    }
  });
  it('filters by type, genre, language, year and runtime', () => {
    expect(filterCurated(CURATED_TITLES, f({ type: 'anime' })).every(isAnime)).toBe(true);
    expect(filterCurated(CURATED_TITLES, f({ type: 'anime' })).length).toBeGreaterThan(0);
    expect(filterCurated(CURATED_TITLES, f({ type: 'tv', language: 'hi' })).every((t) => t.media === 'tv' && t.language === 'hi')).toBe(true);
    expect(filterCurated(CURATED_TITLES, f({ mood: 'suspenseful' })).every((t) => t.genres.some((g) => ['thriller', 'mystery', 'horror'].includes(g)))).toBe(true);
    expect(filterCurated(CURATED_TITLES, f({ yearFrom: 2020 })).every((t) => t.year >= 2020)).toBe(true);
    expect(filterCurated(CURATED_TITLES, f({ type: 'movie', runtime: 'short' })).every((t) => (t.runtime ?? 0) <= 100)).toBe(true);
    expect(filterCurated(CURATED_TITLES, f({}), ['horror']).some((t) => t.genres.includes('horror'))).toBe(false);
  });
});

describe('serviceSearchUrl', () => {
  it('searches for the title where the format is known, else opens the service', () => {
    const india = regionConfig('IN');
    const by = (id: string) => india.platforms.find((p) => p.id === id)!;
    expect(serviceSearchUrl(india, by('apple-tv'), 'Sairat & Co')).toBe('https://tv.apple.com/in/search?term=Sairat%20%26%20Co');
    expect(serviceSearchUrl(india, by('zee5'), 'Sairat')).toBe('https://www.zee5.com/search?q=Sairat');
    expect(serviceSearchUrl(india, by('jiohotstar'), 'Sairat')).toBe('https://www.hotstar.com/in');
  });
});
