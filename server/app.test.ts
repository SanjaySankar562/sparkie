// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { createApp, rateKey } from './app.ts';
import { readEnv } from './env.ts';
import type { TmdbAdapter } from './adapters/tmdb.ts';
import type { PlacesAdapter } from './adapters/places-google.ts';
import type { ChatAdapter } from './adapters/gemini.ts';
import type { MealDbAdapter } from './adapters/mealdb.ts';
import type { AccountsAdapter } from './adapters/accounts-supabase.ts';
import { PublicError } from './errors.ts';
import { DEFAULT_WATCH_FILTERS } from '../src/services/streaming/discover.ts';

const env = readEnv({ PORT: '0' });
const PLACES_PER_HOUR = 60;

const post = (app: ReturnType<typeof createApp>, path: string, body: unknown) =>
  app.request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) });

describe('API without integrations configured', () => {
  const app = createApp(env, { tmdb: null, places: null, chat: null, accounts: null });

  it('reports every integration as off', async () => {
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ movies: false, places: false, chat: false, accounts: false });
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('content-security-policy')).toContain("default-src 'self'");
  });

  it.each([
    ['GET', '/api/watch/providers?region=IN', undefined],
    ['POST', '/api/watch/discover', { filters: DEFAULT_WATCH_FILTERS, region: 'IN', providerIds: [], page: 1 }],
    ['GET', '/api/watch/title/movie/1', undefined],
    ['POST', '/api/restaurants/search', { dish: 'Biryani', area: 'Chennai' }],
    ['POST', '/api/chat', { messages: [{ role: 'user', text: 'hi' }], candidates: [{ kind: 'cook', id: 'dal', name: 'Dal', info: '' }] }],
  ])('%s %s answers 503 not_configured', async (method, path, body) => {
    const res = method === 'GET' ? await app.request(path) : await post(app, path, body);
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ code: 'not_configured' });
  });

  it('DELETE /api/account answers 503 not_configured', async () => {
    const res = await app.request('/api/account', { method: 'DELETE', headers: { authorization: 'Bearer t' } });
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ code: 'not_configured' });
  });

  it('answers unknown API routes with a JSON 404', async () => {
    const res = await app.request('/api/nope');
    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ code: 'not_found' });
  });
});

describe('rate limits behind a proxy', () => {
  const search = vi.fn<PlacesAdapter['search']>(async () => []);
  const app = createApp(readEnv({ TRUST_PROXY: 'true' }), { tmdb: null, places: { search } });
  const find = (xff: string) =>
    app.request('/api/restaurants/search', { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': xff }, body: JSON.stringify({ dish: 'Dosa', area: 'Chennai' }) });
  // Use up one client's hourly restaurant searches; returns the status of the request after that.
  async function exhaust(ips: (i: number) => string) {
    for (let i = 0; i < PLACES_PER_HOUR; i++) expect((await find(ips(i))).status).toBe(200);
    return (await find(ips(PLACES_PER_HOUR))).status;
  }

  it('ignores client-written X-Forwarded-For entries', async () => {
    expect(await exhaust((i) => `10.0.${i}.1, 203.0.113.7`)).toBe(429);
  });

  it('still tells different clients apart', async () => {
    expect((await find('203.0.113.8')).status).toBe(200);
  });

  it('counts a whole IPv6 /64 block as one client', async () => {
    expect(await exhaust((i) => `2001:db8:1:2::${i.toString(16)}`)).toBe(429);
    expect((await find('2001:db8:1:3::1')).status).toBe(200); // the next block is someone else
  });

  it('caps paid searches for all clients together', async () => {
    const own = createApp(readEnv({ TRUST_PROXY: 'true' }), { tmdb: null, places: { search } });
    const from = (ip: string) =>
      own.request('/api/restaurants/search', { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify({ dish: 'Dosa', area: 'Chennai' }) });
    // 500 different addresses, one search each, use up the hourly total; the next new address is refused.
    for (let i = 0; i < 500; i++) expect((await from(`198.51.${i >> 8}.${i & 255}`)).status).toBe(200);
    expect((await from('192.0.2.1')).status).toBe(429);
  });

  it('counts clients by the host header named in CLIENT_IP_HEADER (Render)', async () => {
    const own = createApp(readEnv({ CLIENT_IP_HEADER: 'true-client-ip' }), { tmdb: null, places: { search } });
    const from = (ip: string, xff: string) =>
      own.request('/api/restaurants/search', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'true-client-ip': ip, 'x-forwarded-for': xff },
        body: JSON.stringify({ dish: 'Dosa', area: 'Chennai' }),
      });
    // A new X-Forwarded-For each time doesn't help: the host's header says it's the same visitor.
    for (let i = 0; i < PLACES_PER_HOUR; i++) expect((await from('203.0.113.50', `10.1.0.${i}`)).status).toBe(200);
    expect((await from('203.0.113.50', '10.1.9.9')).status).toBe(429);
    expect((await from('203.0.113.51', '10.1.0.1')).status).toBe(200);
  });

  it('refuses oversized bodies', async () => {
    const res = await post(app, '/api/restaurants/search', { dish: 'A'.repeat(6_000), area: 'Chennai' });
    expect(res.status).toBe(413);
  });
});

describe('rateKey', () => {
  it('keeps IPv4 as is and reduces IPv6 to its /64 block', () => {
    expect(rateKey('203.0.113.7')).toBe('203.0.113.7');
    expect(rateKey('::ffff:203.0.113.7')).toBe('::ffff:203.0.113.7');
    expect(rateKey('2001:DB8::1')).toBe('2001:db8:0:0::/64');
    expect(rateKey('2001:0db8:0001:0002:aaaa:bbbb:cccc:dddd')).toBe('2001:db8:1:2::/64');
    expect(rateKey('::1')).toBe('0:0:0:0::/64');
  });
});

describe('watch endpoints', () => {
  const discover = vi.fn<TmdbAdapter['discover']>(async () => ({ results: [], skipped: [], pages: 1 }));
  const tmdb: TmdbAdapter = { providers: async () => [], discover, details: async () => Promise.reject(new Error('unused')), search: async () => [] };
  const app = createApp(env, { tmdb, places: null });

  it('passes the country’s certificates for the age filter', async () => {
    const res = await post(app, '/api/watch/discover', { filters: { ...DEFAULT_WATCH_FILTERS, age: 'kids' }, region: 'GB', providerIds: [8], page: 1 });
    expect(res.status).toBe(200);
    expect(discover).toHaveBeenCalledWith(expect.objectContaining({ age: 'kids' }), { region: 'GB', providerIds: [8], certifications: 'U|PG', page: 1 });
  });

  it('rejects unsupported countries and malformed filters', async () => {
    expect((await post(app, '/api/watch/discover', { filters: DEFAULT_WATCH_FILTERS, region: 'XX', providerIds: [], page: 1 })).status).toBe(400);
    expect((await post(app, '/api/watch/discover', { filters: { ...DEFAULT_WATCH_FILTERS, language: 'english' }, region: 'IN', providerIds: [], page: 1 })).status).toBe(400);
    expect((await app.request('/api/watch/title/person/5')).status).toBe(400);
  });

  it('searches titles by name, trimmed, and needs at least 2 letters', async () => {
    const search = vi.fn<TmdbAdapter['search']>(async () => []);
    const own = createApp(env, { tmdb: { ...tmdb, search }, places: null });
    expect((await own.request('/api/watch/search?q=%20panchayat%20')).status).toBe(200);
    expect(search).toHaveBeenCalledWith('panchayat');
    expect((await own.request('/api/watch/search?q=a')).status).toBe(400);
    expect((await createApp(env, { tmdb: null, places: null }).request('/api/watch/search?q=panchayat')).status).toBe(503);
  });
});

describe('title details with direct links', () => {
  const details = { id: 'tmdb:movie:5', title: 'Film' } as unknown as Awaited<ReturnType<TmdbAdapter['details']>>;
  const tmdb: TmdbAdapter = { providers: async () => [], discover: async () => ({ results: [], skipped: [], pages: 1 }), details: async () => details, search: async () => [] };

  it('adds the links when the links service answers', async () => {
    const links = { links: async () => [{ service: 'Netflix', url: 'https://www.netflix.com/title/5' }] };
    const res = await createApp(env, { tmdb, places: null, links }).request('/api/watch/title/movie/5?region=IN');
    expect(await res.json()).toMatchObject({ title: 'Film', links: [{ service: 'Netflix' }] });
  });

  it('stops asking for links once all visitors together reach the hourly cap', async () => {
    const lookup = vi.fn(async () => [{ service: 'Netflix', url: 'https://www.netflix.com/title/5' }]);
    const app = createApp(env, { tmdb, places: null, links: { links: lookup } });
    for (let i = 0; i < 41; i++) await app.request(`/api/watch/title/movie/${i + 1}?region=IN`);
    expect(lookup).toHaveBeenCalledTimes(40);
    const res = await app.request('/api/watch/title/movie/99?region=IN');
    expect(res.status).toBe(200);
    expect(await res.json()).not.toHaveProperty('links');
  });

  it('skips the links lookup for links=0 (watchlist refresh)', async () => {
    const lookup = vi.fn(async () => [{ service: 'Netflix', url: 'https://www.netflix.com/title/5' }]);
    const res = await createApp(env, { tmdb, places: null, links: { links: lookup } }).request('/api/watch/title/movie/5?region=IN&links=0');
    expect(res.status).toBe(200);
    expect(lookup).not.toHaveBeenCalled();
  });

  it('still returns the details when the links service fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const links = { links: async () => Promise.reject(new Error('quota used up')) };
    const res = await createApp(env, { tmdb, places: null, links }).request('/api/watch/title/movie/5?region=IN');
    expect(res.status).toBe(200);
    expect(await res.json()).not.toHaveProperty('links');
    warn.mockRestore();
  });
});

describe('restaurant search endpoint', () => {
  const search = vi.fn<PlacesAdapter['search']>(async () => []);
  const app = createApp(env, { tmdb: null, places: { search } });

  it('needs an area or a location', async () => {
    expect((await post(app, '/api/restaurants/search', { dish: 'Dosa' })).status).toBe(400);
  });

  it('builds the query from the dish and area', async () => {
    const res = await post(app, '/api/restaurants/search', { dish: 'Masala Dosa', area: 'Indiranagar, Bengaluru' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ results: [], source: 'Google Maps' });
    expect(search).toHaveBeenCalledWith('Masala Dosa restaurant in Indiranagar, Bengaluru', undefined);
  });
});


describe('chat endpoint', () => {
  const chat = vi.fn<ChatAdapter['chat']>(async () => ({ reply: 'Try dal', picks: ['dal'] }));
  const app = createApp(env, { tmdb: null, places: null, chat: { chat } });
  const dal = { kind: 'cook', id: 'dal', name: 'Dal', info: 'vegan, Indian' };

  it('passes a valid conversation through', async () => {
    const res = await post(app, '/api/chat', { messages: [{ role: 'user', text: 'Something light' }], candidates: [dal] });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ reply: 'Try dal', picks: ['dal'] });
    expect(chat).toHaveBeenCalledWith([{ role: 'user', text: 'Something light' }], [dal]);
  });

  it('rejects bad requests before they reach Gemini', async () => {
    const calls = chat.mock.calls.length;
    const many = Array.from({ length: 13 }, (_, i) => ({ role: i % 2 ? 'model' : 'user', text: 'x' }));
    expect((await post(app, '/api/chat', { messages: many, candidates: [dal] })).status).toBe(400);
    expect((await post(app, '/api/chat', { messages: [{ role: 'model', text: 'hi' }], candidates: [dal] })).status).toBe(400);
    expect((await post(app, '/api/chat', { messages: [{ role: 'user', text: 'hi' }], candidates: [{ ...dal, id: 'Bad ID!' }] })).status).toBe(400);
    expect(chat.mock.calls.length).toBe(calls);
  });
});

describe('account deletion endpoint', () => {
  const deleteAccount = vi.fn<AccountsAdapter['deleteAccount']>(async () => {});
  const app = createApp(env, { tmdb: null, accounts: { deleteAccount } });
  const del = (authorization?: string) => app.request('/api/account', { method: 'DELETE', headers: authorization ? { authorization } : {} });

  it('needs a bearer token and never calls Supabase without one', async () => {
    for (const auth of [undefined, 'Basic abc', 'Bearer ', 'Bearer a b']) {
      const res = await del(auth);
      expect(res.status).toBe(401);
      expect(await res.json()).toMatchObject({ code: 'unauthorized' });
    }
    expect(deleteAccount).not.toHaveBeenCalled();
  });

  it('deletes the account the token belongs to', async () => {
    const res = await del('Bearer user-token');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ deleted: true });
    expect(deleteAccount).toHaveBeenCalledWith('user-token');
  });

  it('passes on a rejected token as 401', async () => {
    deleteAccount.mockRejectedValueOnce(new PublicError(401, 'unauthorized', 'Your sign-in has expired.'));
    const res = await del('Bearer expired');
    expect(res.status).toBe(401);
  });
});

describe('readEnv', () => {
  it('turns account deletion on only with both the Supabase URL and the secret key', () => {
    expect(readEnv({ SUPABASE_SECRET_KEY: 'k' }).accounts).toBeNull();
    expect(readEnv({ VITE_SUPABASE_URL: 'https://p.supabase.co' }).accounts).toBeNull();
    expect(readEnv({ VITE_SUPABASE_URL: 'https://p.supabase.co', SUPABASE_SECRET_KEY: 'k' }).accounts).toEqual({ url: 'https://p.supabase.co', secretKey: 'k' });
  });

  it('treats an unexpanded ${NAME} placeholder from .env as a missing key', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(readEnv({ TMDB_READ_TOKEN: '${TMDB_READ_TOKEN}' }).tmdb).toBeNull();
    expect(warn).toHaveBeenCalledOnce();
    expect(readEnv({ TMDB_READ_TOKEN: ' real-token ' }).tmdb).toEqual({ readToken: 'real-token', apiKey: undefined });
    warn.mockRestore();
  });
});

describe('TheMealDB endpoints', () => {
  const search = vi.fn<MealDbAdapter['search']>(async () => []);
  const meal = vi.fn<MealDbAdapter['meal']>(async () => null);
  const byCountry = vi.fn<MealDbAdapter['byCountry']>(async () => []);
  const app = createApp(env, { tmdb: null, places: null, meals: { search, meal, byCountry } });

  it('searches by a trimmed name of at least 2 letters', async () => {
    expect((await app.request('/api/meals/search?q=%20dal%20')).status).toBe(200);
    expect(search).toHaveBeenCalledWith('dal');
    expect((await app.request('/api/meals/search?q=d')).status).toBe(400);
  });

  it('looks up digit ids only, and answers 404 for an unknown one', async () => {
    expect((await app.request('/api/meals/52785')).status).toBe(404);
    expect(meal).toHaveBeenCalledWith('52785');
    expect((await app.request('/api/meals/abc')).status).toBe(400);
  });

  it('lists a cuisine by its country name, and only a cuisine on the list', async () => {
    expect((await app.request('/api/meals/area/United%20States')).status).toBe(200);
    expect(byCountry).toHaveBeenCalledWith('United States');
    expect((await app.request('/api/meals/area/Indian')).status).toBe(400);
    expect(byCountry).toHaveBeenCalledTimes(1);
  });
});
