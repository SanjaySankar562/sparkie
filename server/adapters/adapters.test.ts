// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { createTmdb } from './tmdb.ts';
import { createGooglePlaces } from './places-google.ts';
import { createStreamingLinks } from './streaming-links.ts';
import { createGemini } from './gemini.ts';
import { createMealDb } from './mealdb.ts';
import { createSupabaseAccounts } from './accounts-supabase.ts';
import { DEFAULT_WATCH_FILTERS } from '../../src/services/streaming/discover.ts';

// The Supabase admin client, faked: getUser says whose token it is, deleteUser removes them.
const getUser = vi.fn();
const deleteUser = vi.fn(async () => ({ error: null }));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: { getUser, admin: { deleteUser } } }) }));

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const urlOf = (input: unknown) => new URL(input instanceof Request ? input.url : String(input));

describe('TMDB adapter', () => {
  it('maps discover results and interleaves movies and series', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
      const url = urlOf(input);
      if (url.pathname.endsWith('/discover/movie')) {
        return json({ results: [{ id: 1, title: 'Film', overview: 'A film', poster_path: '/p.jpg', release_date: '2021-05-01', genre_ids: [35], original_language: 'hi', vote_average: 7.46, vote_count: 900 }] });
      }
      return json({ results: [{ id: 2, name: 'Show', overview: 'A show', poster_path: null, first_air_date: '2019-01-01', genre_ids: [10765], original_language: 'en', vote_average: 8, vote_count: 0 }] });
    });
    const tmdb = createTmdb({ readToken: 'tok' }, fetchMock as typeof fetch);
    const res = await tmdb.discover({ ...DEFAULT_WATCH_FILTERS }, { region: 'IN', providerIds: [8], page: 1 });

    expect(res.results.map((t) => t.id)).toEqual(['tmdb:movie:1', 'tmdb:tv:2']);
    expect(res.results[0]).toMatchObject({ title: 'Film', year: 2021, poster: 'https://image.tmdb.org/t/p/w500/p.jpg', genres: ['comedy'], rating: { value: 7.5, count: 900, source: 'TMDB' } });
    expect(res.results[1]).toMatchObject({ genres: ['scifi', 'fantasy'], rating: undefined, poster: null });
    const [first] = fetchMock.mock.calls;
    expect((first![1]!.headers as Record<string, string>).authorization).toBe('Bearer tok');
    expect(urlOf(first![0]).searchParams.get('with_watch_providers')).toBe('8');
    expect(urlOf(first![0]).searchParams.get('watch_region')).toBe('IN');
  });

  it('searches films and series by name and drops people', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL) =>
      json({
        results: [
          { media_type: 'person', id: 9, name: 'An Actor' },
          { media_type: 'tv', id: 2, name: 'Panchayat', overview: 'A village office', first_air_date: '2020-04-03', genre_ids: [35] },
          { media_type: 'movie', id: 3, title: 'No Info' },
        ],
      }),
    );
    const res = await createTmdb({ readToken: 't' }, fetchMock as typeof fetch).search('panchayat');
    expect(res.map((t) => t.id)).toEqual(['tmdb:tv:2']);
    expect(res[0]).toMatchObject({ title: 'Panchayat', media: 'tv', year: 2020 });
    const url = urlOf(fetchMock.mock.calls[0]![0]);
    expect(url.pathname).toBe('/3/search/multi');
    expect(url.searchParams.get('query')).toBe('panchayat');
    expect(url.searchParams.get('include_adult')).toBe('false');
  });

  it('finds a title by name and year, that year first, and still searches the full text', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) =>
      urlOf(input).searchParams.get('query') === 'scene'
        ? json({ results: [{ media_type: 'tv', id: 4, name: 'Crime Scene', overview: 'Old', first_air_date: '2014-05-10' }, { media_type: 'movie', id: 5, title: 'Scene', overview: 'New', release_date: '2026-11-05' }] })
        : json({ results: [{ media_type: 'movie', id: 6, title: 'Something Else', overview: 'Fuzzy match', release_date: '2024-09-11' }] }),
    );
    const tmdb = createTmdb({ readToken: 't' }, fetchMock as typeof fetch);
    expect((await tmdb.search('scene 2026')).map((t) => t.id)).toEqual(['tmdb:movie:5', 'tmdb:movie:6']);
    expect(fetchMock.mock.calls.map((c) => urlOf(c[0]).searchParams.get('query')).sort()).toEqual(['scene', 'scene 2026']);

    fetchMock.mockClear();
    await tmdb.search('2012'); // a year alone is a name
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('skips series when the filters can’t apply to them', async () => {
    const fetchMock = vi.fn(async () => json({ results: [] }));
    const tmdb = createTmdb({ apiKey: 'k' }, fetchMock as typeof fetch);
    const res = await tmdb.discover({ ...DEFAULT_WATCH_FILTERS, genres: ['horror'] }, { region: 'IN', providerIds: [], page: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(urlOf(fetchMock.mock.calls[0]![0 as never]).searchParams.get('api_key')).toBe('k');
    expect(res.skipped).toEqual([{ media: 'tv', reason: expect.any(String) }]);
  });

  it('returns availability only for the requested country', async () => {
    const fetchMock = vi.fn(async () =>
      json({
        id: 5,
        title: 'Film',
        overview: '',
        poster_path: '/x.jpg',
        release_date: '2020-01-01',
        genres: [{ id: 18 }],
        runtime: 130,
        imdb_id: 'tt1',
        'watch/providers': {
          results: {
            IN: { link: 'https://www.themoviedb.org/movie/5/watch?locale=IN', flatrate: [{ provider_id: 8, provider_name: 'Netflix', logo_path: '/n.png' }] },
            US: { flatrate: [{ provider_id: 15, provider_name: 'Hulu', logo_path: null }] },
          },
        },
        release_dates: { results: [{ iso_3166_1: 'IN', release_dates: [{ certification: '' }, { certification: 'UA' }] }] },
      }),
    );
    const d = await createTmdb({ readToken: 't' }, fetchMock as typeof fetch).details('movie', 5, 'IN');
    expect(d.availability.flatrate).toEqual([{ id: 8, name: 'Netflix', logo: 'https://image.tmdb.org/t/p/w92/n.png' }]);
    expect(d.availability.link).toContain('locale=IN');
    expect(d).toMatchObject({ certification: 'UA', runtime: 130, imdbId: 'tt1', genres: ['drama'] });
  });

  it('turns HTTP failures into safe errors', async () => {
    const tmdb = createTmdb({ readToken: 'bad' }, (async () => json({}, 401)) as typeof fetch);
    await expect(tmdb.providers('IN')).rejects.toMatchObject({ status: 503, code: 'movies_auth' });
  });

  it('reports how many pages TMDB has, so the app can offer more titles', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => json({ results: [], total_pages: urlOf(input).pathname.endsWith('/movie') ? 3 : 7 }));
    const res = await createTmdb({ readToken: 't' }, fetchMock as typeof fetch).discover({ ...DEFAULT_WATCH_FILTERS }, { region: 'IN', providerIds: [], page: 1 });
    expect(res.pages).toBe(7);
  });

  it('retries once when the connection is cut, but not after a timeout', async () => {
    const reset = vi.fn().mockRejectedValueOnce(new TypeError('fetch failed')).mockImplementation(async () => json({ results: [] }));
    await createTmdb({ readToken: 't' }, reset as typeof fetch).providers('IN');
    expect(reset).toHaveBeenCalledTimes(3); // movie list (cut, then retried) + series list

    const slow = vi.fn(async () => Promise.reject(new DOMException('timed out', 'TimeoutError')));
    await expect(createTmdb({ readToken: 't' }, slow as typeof fetch).details('movie', 1, 'IN')).rejects.toMatchObject({ status: 504 });
    expect(slow).toHaveBeenCalledTimes(1);
  });
});

describe('Google Places adapter', () => {
  it('maps places and only sends coarse coordinates', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      json({ places: [{ id: 'p1', displayName: { text: 'Dosa Corner' }, formattedAddress: 'MG Road', rating: 4.4, userRatingCount: 1200, priceLevel: 'PRICE_LEVEL_INEXPENSIVE', googleMapsUri: 'https://maps.google.com/?cid=1', currentOpeningHours: { openNow: true } }] }),
    );
    const results = await createGooglePlaces('key', fetchMock as typeof fetch).search('Dosa restaurant', { lat: 12.971599, lng: 77.594566 });
    expect(results).toEqual([{ id: 'p1', name: 'Dosa Corner', address: 'MG Road', rating: 4.4, ratingCount: 1200, priceLevel: 1, openNow: true, mapsUrl: 'https://maps.google.com/?cid=1' }]);
    const init = fetchMock.mock.calls[0]![1]!;
    expect((init.headers as Record<string, string>)['X-Goog-FieldMask']).toContain('places.rating');
    expect(JSON.parse(init.body as string).locationBias.circle.center).toEqual({ latitude: 12.97, longitude: 77.59 });
  });
});

describe('streaming links adapter', () => {
  const show = {
    streamingOptions: {
      in: [
        { service: { name: 'Netflix' }, type: 'subscription', link: 'https://www.netflix.com/title/1' },
        { service: { name: 'Netflix' }, type: 'subscription', link: 'https://www.netflix.com/title/1?4k' },
        { service: { name: 'Prime Video' }, type: 'rent', link: 'https://www.primevideo.com/detail/X' },
        { service: { name: 'Apple TV' }, type: 'addon', link: 'https://tv.apple.com/in/movie/x' },
        { service: { name: 'Zee5' }, type: 'free', link: 'https://www.zee5.com/movies/details/x/1' },
      ],
    },
  };

  it('keeps one link per subscription or free service, asked for by TMDB id and country', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => json(show));
    const links = await createStreamingLinks('key-1', fetchMock as typeof fetch).links('movie', 42, 'IN');
    expect(links).toEqual([
      { service: 'Netflix', url: 'https://www.netflix.com/title/1' },
      { service: 'Zee5', url: 'https://www.zee5.com/movies/details/x/1' },
    ]);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(urlOf(url).pathname).toBe('/v4/shows/movie/42');
    expect(urlOf(url).searchParams.get('country')).toBe('in');
    expect((init!.headers as Record<string, string>)['X-API-Key']).toBe('key-1');
  });

  it('answers a repeated title from its cache, to save the monthly quota', async () => {
    const fetchMock = vi.fn(async () => json(show));
    const adapter = createStreamingLinks('k', fetchMock as typeof fetch);
    await adapter.links('tv', 7, 'IN');
    await adapter.links('tv', 7, 'IN');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('treats an unknown title as no links, and other failures as errors', async () => {
    expect(await createStreamingLinks('k', (async () => json({}, 404)) as typeof fetch).links('movie', 1, 'IN')).toEqual([]);
    await expect(createStreamingLinks('k', (async () => json({}, 429)) as typeof fetch).links('movie', 1, 'IN')).rejects.toMatchObject({ status: 502 });
  });
});


describe('Gemini chat adapter', () => {
  const candidates = [
    { kind: 'cook' as const, id: 'egg-curry', name: 'Egg Curry', info: 'eggetarian, Indian, 35 min' },
    { kind: 'order' as const, id: 'o-chicken-biryani', name: 'Chicken Biryani', info: 'nonveg, Hyderabadi' },
  ];
  const answer = (out: unknown) => json({ candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] });

  it('keeps the key in a header, sends the candidates and asks for JSON', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => answer({ reply: 'Try egg curry!', picks: ['egg-curry'] }));
    const r = await createGemini('k', fetchMock as typeof fetch).chat([{ role: 'user', text: 'Something with egg' }], candidates);
    const [input, init] = fetchMock.mock.calls[0]!;
    expect(urlOf(input).search).toBe('');
    expect((init!.headers as Record<string, string>)['x-goog-api-key']).toBe('k');
    const body = JSON.parse(String(init!.body)) as { systemInstruction: { parts: { text: string }[] }; contents: unknown[]; generationConfig: { responseMimeType: string } };
    expect(body.systemInstruction.parts[0]!.text).toContain('egg-curry | cook at home | Egg Curry');
    expect(body.contents).toEqual([{ role: 'user', parts: [{ text: 'Something with egg' }] }]);
    expect(body.generationConfig.responseMimeType).toBe('application/json');
    expect(r).toEqual({ reply: 'Try egg curry!', picks: ['egg-curry'] });
  });

  it('drops picks that were not candidates, so it cannot invent dishes', async () => {
    const fetchMock = vi.fn(async () => answer({ reply: 'Here you go', picks: ['made-up-dish', 'o-chicken-biryani', 'o-chicken-biryani'] }));
    const r = await createGemini('k', fetchMock as typeof fetch).chat([{ role: 'user', text: 'Biryani?' }], candidates);
    expect(r.picks).toEqual(['o-chicken-biryani']);
  });

  it('tells the bot not to look up films and series when the server can’t search them', async () => {
    const prompt = async (titleSearch: boolean) => {
      const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => answer({ reply: 'Hi', picks: [] }));
      await createGemini('k', fetchMock as typeof fetch, { titleSearch }).chat([{ role: 'user', text: 'Top Gun?' }], candidates);
      return (JSON.parse(String(fetchMock.mock.calls[0]![1]!.body)) as { systemInstruction: { parts: { text: string }[] } }).systemInstruction.parts[0]!.text;
    };
    const off = await prompt(false);
    expect(off).toContain('Films and shows can\'t be looked up here');
    expect(off).not.toContain('specific title');
    expect(await prompt(true)).toContain('specific title');
  });

  it('passes on a name to search for, trimmed, and drops one too short or not a string', async () => {
    const chat = (out: unknown) => createGemini('k', (async () => answer(out)) as typeof fetch).chat([{ role: 'user', text: 'Police Story?' }], candidates);
    expect(await chat({ reply: 'Not in my list', picks: [], search: '  Police Story ' })).toEqual({ reply: 'Not in my list', picks: [], search: 'Police Story' });
    expect(await chat({ reply: 'Hmm', picks: [], search: ' a' })).toEqual({ reply: 'Hmm', picks: [] });
    expect(await chat({ reply: 'Hmm', picks: [], search: 5 })).toEqual({ reply: 'Hmm', picks: [] });
  });

  it('says plainly when the quota is used up or the key is bad', async () => {
    await expect(createGemini('k', (async () => json({}, 429)) as typeof fetch).chat([{ role: 'user', text: 'hi' }], candidates)).rejects.toMatchObject({ status: 429, code: 'chat_quota' });
    const badKey = (async () => json({ error: { status: 'INVALID_ARGUMENT', details: [{ reason: 'API_KEY_INVALID' }] } }, 400)) as typeof fetch;
    await expect(createGemini('k', badKey).chat([{ role: 'user', text: 'hi' }], candidates)).rejects.toMatchObject({ status: 503, code: 'chat_auth' });
  });
});

describe('Supabase accounts adapter', () => {
  const accounts = createSupabaseAccounts('https://x.supabase.co', 'secret');

  it('never deletes anyone for a token Supabase rejects', async () => {
    deleteUser.mockClear();
    getUser.mockResolvedValue({ data: { user: null }, error: { status: 401, message: 'invalid JWT' } });
    await expect(accounts.deleteAccount('forged')).rejects.toMatchObject({ status: 401, code: 'unauthorized' });
    getUser.mockResolvedValue({ data: { user: null }, error: { status: 500, message: 'down' } });
    await expect(accounts.deleteAccount('any')).rejects.toMatchObject({ status: 502 });
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it('deletes exactly the user the token belongs to', async () => {
    deleteUser.mockClear();
    getUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null });
    await accounts.deleteAccount('good');
    expect(getUser).toHaveBeenLastCalledWith('good');
    expect(deleteUser).toHaveBeenCalledExactlyOnceWith('user-1');
  });
});

describe('TheMealDB adapter', () => {
  const raw = {
    idMeal: '52785',
    strMeal: 'Dal fry',
    strCategory: 'Vegetarian',
    strArea: 'Indian',
    strMealThumb: 'https://www.themealdb.com/images/media/meals/x.jpg',
    strInstructions: 'STEP 1\r\nSoak the dal.\r\n\r\n2.\r\nCook it soft.',
    strYoutube: 'javascript:alert(1)',
    strSource: 'https://example.com/dal',
    strIngredient1: 'Toor dal',
    strMeasure1: '1 cup',
    strIngredient2: ' ',
    strMeasure2: ' ',
    strIngredient3: null,
  };

  it('maps a meal: steps without bare step numbers, no blank ingredients, only http links', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL) => json({ meals: [raw] }));
    const meal = await createMealDb('1', fetchMock as typeof fetch).meal('52785');
    expect(urlOf(fetchMock.mock.calls[0]![0]).pathname).toBe('/api/json/v1/1/lookup.php');
    expect(meal).toEqual({
      id: '52785',
      name: 'Dal fry',
      category: 'Vegetarian',
      area: 'Indian',
      photo: 'https://www.themealdb.com/images/media/meals/x.jpg',
      ingredients: [{ name: 'Toor dal', measure: '1 cup' }],
      steps: ['Soak the dal.', 'Cook it soft.'],
      youtube: null,
      source: 'https://example.com/dal',
    });
  });

  it('returns nothing for no match, and a clear error when TheMealDB is down', async () => {
    const db = createMealDb('1', (async () => json({ meals: null })) as typeof fetch);
    expect(await db.search('zzzz')).toEqual([]);
    expect(await db.meal('1')).toBeNull();
    await expect(createMealDb('1', (async () => json({}, 500)) as typeof fetch).search('dal')).rejects.toMatchObject({ status: 502 });
  });

  it('filters a cuisine by country name and keeps every dish', async () => {
    const rows = Array.from({ length: 15 }, (_, i) => ({ idMeal: String(52700 + i), strMeal: `Dish ${i}`, strMealThumb: 'https://evil.example/x.jpg', strArea: 'Indian' }));
    const fetchMock = vi.fn(async (_input: RequestInfo | URL) => json({ meals: rows }));
    const found = await createMealDb('1', fetchMock as typeof fetch).byCountry('United States');
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('filter.php?a=United%20States');
    expect(found).toHaveLength(15);
    expect(found[0]).toEqual({ id: '52700', name: 'Dish 0', category: null, area: 'Indian', photo: null });
  });
});
