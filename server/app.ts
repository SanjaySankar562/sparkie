import { Hono, type Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { bodyLimit } from 'hono/body-limit';
import { secureHeaders } from 'hono/secure-headers';
import { getConnInfo } from '@hono/node-server/conninfo';
import { z } from 'zod';
import { AGE_LIMITS, CONTENT_TYPES, RUNTIMES } from '../src/services/streaming/discover.ts';
import { REGIONS, regionConfig } from '../src/services/streaming/regions.ts';
import type { ServerEnv } from './env.ts';
import { PublicError, notConfigured } from './errors.ts';
import { createTmdb, type TmdbAdapter } from './adapters/tmdb.ts';
import { createGooglePlaces, type PlacesAdapter } from './adapters/places-google.ts';
import { createStreamingLinks, type LinksAdapter } from './adapters/streaming-links.ts';
import { createGemini, type ChatAdapter } from './adapters/gemini.ts';
import { createMealDb, type MealDbAdapter } from './adapters/mealdb.ts';
import { createSupabaseAccounts, type AccountsAdapter } from './adapters/accounts-supabase.ts';
import { CHAT_KINDS, CHAT_LIMITS } from '../src/services/chat/types.ts';
import { WORLD_CUISINES } from '../src/services/meals/types.ts';

export interface AppDeps {
  tmdb?: TmdbAdapter | null;
  places?: PlacesAdapter | null;
  links?: LinksAdapter | null;
  chat?: ChatAdapter | null;
  accounts?: AccountsAdapter | null;
  meals?: MealDbAdapter | null;
  /** CSP hashes ('sha256-…') of inline scripts in the built index.html. */
  scriptHashes?: string[];
}

const PLACES_PER_HOUR = 60;
// All clients together: paid Google searches an hour, so many addresses can't run up the bill.
const PLACES_TOTAL_PER_HOUR = 500;
const REQUESTS_PER_MINUTE = 120;
// Chat messages: each one costs Gemini quota (or money, on the paid tier).
const CHAT_PER_HOUR = 30;
const CHAT_TOTAL_PER_HOUR = 500;
// Direct streaming links, all clients together: the free plan is 1,000 calls a month, so one
// visitor stepping through title ids mustn't use it up. Past this, titles fall back to search links.
const LINKS_TOTAL_PER_HOUR = 40;
// Account deletions: a person needs one; this only bounds calls to Supabase's admin API.
const ACCOUNT_DELETES_PER_HOUR = 10;
const REGION_CODES = REGIONS.map((r) => r.code) as [string, ...string[]];

const WatchFiltersSchema = z.object({
  type: z.enum(CONTENT_TYPES),
  genres: z.array(z.string().max(30)).max(20),
  mood: z.string().max(30).nullable(),
  language: z.string().regex(/^[a-z]{2}$/).nullable(),
  originCountry: z.string().regex(/^[A-Z]{2}$/).nullable(),
  yearFrom: z.number().int().min(1900).max(2100).nullable(),
  yearTo: z.number().int().min(1900).max(2100).nullable(),
  minRating: z.number().min(0).max(10).nullable(),
  runtime: z.enum(RUNTIMES),
  age: z.enum(AGE_LIMITS),
});

const Schemas = {
  discover: z.object({
    filters: WatchFiltersSchema,
    region: z.enum(REGION_CODES),
    providerIds: z.array(z.number().int().positive()).max(30),
    page: z.number().int().min(1).max(20).default(1),
  }),
  title: z.object({ media: z.enum(['movie', 'tv']), id: z.coerce.number().int().positive(), region: z.enum(REGION_CODES) }),
  restaurants: z
    .object({
      dish: z.string().trim().min(1).max(80),
      area: z.string().trim().max(120).optional(),
      lat: z.number().min(-90).max(90).optional(),
      lng: z.number().min(-180).max(180).optional(),
    })
    .refine((b) => b.area || (b.lat !== undefined && b.lng !== undefined), 'Give an area or a location'),
  chat: z.object({
    messages: z
      .array(z.object({ role: z.enum(['user', 'model']), text: z.string().trim().min(1).max(500) }))
      .min(1)
      .max(12)
      .refine((m) => m.at(-1)?.role === 'user', 'The last message must be the person’s'),
    candidates: z
      .array(
        z.object({
          kind: z.enum(CHAT_KINDS),
          id: z.string().regex(CHAT_LIMITS.id),
          name: z.string().min(1).max(CHAT_LIMITS.name),
          info: z.string().max(CHAT_LIMITS.info),
        }),
      )
      .min(1)
      .max(CHAT_LIMITS.candidates),
  }),
};

function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const r = schema.safeParse(data);
  if (!r.success) throw new PublicError(400, 'invalid_request', r.error.issues[0]?.message ?? 'Invalid request');
  return r.data;
}

async function jsonBody(c: Context): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    throw new PublicError(400, 'invalid_json', 'Request body must be JSON.');
  }
}

/**
 * The key a client is counted under. One home or phone gets a whole block of IPv6 addresses
 * (the first 4 of 8 groups, a "/64"), so we count the block, not the single address.
 * Otherwise someone could switch address on every request and never hit a limit.
 */
export function rateKey(ip: string): string {
  // An IPv4 address, or one written in IPv6 form (::ffff:1.2.3.4): count it as it is.
  if (!ip.includes(':') || ip.toLowerCase().startsWith('::ffff:')) return ip;
  // "::" stands for a run of zero groups; expand it so we can take the first 4 groups.
  const [head = '', tail = ''] = ip.split('%')[0]!.toLowerCase().split('::');
  const h = head ? head.split(':') : [];
  const t = tail ? tail.split(':') : [];
  const groups = [...h, ...Array<string>(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t];
  return `${groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

/** Fixed-window in-memory limiter (per process — use a shared store if you run several instances). */
export function rateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, { n: number; reset: number }>();
  let nextSweep = 0;
  return (key: string): boolean => {
    const now = Date.now();
    // Throw away expired counters once per window, not on every request, so a flood of new
    // addresses can't make each request scan the whole list.
    if (now >= nextSweep) {
      for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
      nextSweep = now + windowMs;
    }
    const h = hits.get(key);
    if (!h || h.reset <= now) {
      hits.set(key, { n: 1, reset: now + windowMs });
      return true;
    }
    h.n += 1;
    return h.n <= limit;
  };
}

export function createApp(env: ServerEnv, deps: AppDeps = {}) {
  const tmdb = deps.tmdb !== undefined ? deps.tmdb : env.tmdb ? createTmdb(env.tmdb) : null;
  const places = deps.places !== undefined ? deps.places : env.places ? createGooglePlaces(env.places.apiKey) : null;
  const links = deps.links !== undefined ? deps.links : env.streamingLinks ? createStreamingLinks(env.streamingLinks.apiKey) : null;
  const chat = deps.chat !== undefined ? deps.chat : env.gemini ? createGemini(env.gemini.apiKey, fetch, { titleSearch: tmdb !== null }) : null;
  const meals = deps.meals !== undefined ? deps.meals : createMealDb(env.mealdbKey);
  const accounts = deps.accounts !== undefined ? deps.accounts : env.accounts ? createSupabaseAccounts(env.accounts.url, env.accounts.secretKey) : null;

  // The client's rate-limit key: its IPv4 address, or its IPv6 block (see rateKey).
  const ipOf = (c: Context): string => {
    // Only for a header the host itself sets: a visitor could write any other one.
    const hostSays = env.clientIpHeader && c.req.header(env.clientIpHeader)?.trim();
    if (hostSays) return rateKey(hostSays);
    if (env.trustProxy) {
      // The last entry is the one your proxy added; earlier entries come from the client and can be faked.
      const xff = c.req.header('x-forwarded-for');
      if (xff) return rateKey(xff.split(',').at(-1)!.trim());
    }
    try {
      return rateKey(getConnInfo(c).remote.address ?? 'unknown');
    } catch {
      return 'unknown';
    }
  };
  const general = rateLimiter(REQUESTS_PER_MINUTE, 60_000);
  const placesLimit = rateLimiter(PLACES_PER_HOUR, 3_600_000);
  const placesTotal = rateLimiter(PLACES_TOTAL_PER_HOUR, 3_600_000);
  const chatLimit = rateLimiter(CHAT_PER_HOUR, 3_600_000);
  const chatTotal = rateLimiter(CHAT_TOTAL_PER_HOUR, 3_600_000);
  const deleteLimit = rateLimiter(ACCOUNT_DELETES_PER_HOUR, 3_600_000);
  const linksTotal = rateLimiter(LINKS_TOTAL_PER_HOUR, 3_600_000);

  const app = new Hono();

  const images = ["'self'", 'data:', 'blob:', 'https://upload.wikimedia.org', 'https://thumb.wikimedia.org', 'https://image.tmdb.org', 'https://www.themealdb.com'];
  app.use(
    '*',
    secureHeaders({
      contentSecurityPolicy: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", ...(deps.scriptHashes ?? []).map((h) => `'${h}'`)],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: images,
        // The service worker fetches (and caches) photos, so those hosts are listed here too.
        connectSrc: ["'self'", 'https://en.wikipedia.org', ...images.slice(3), ...env.connectOrigins],
        fontSrc: ["'self'"],
        manifestSrc: ["'self'"],
        workerSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
      crossOriginEmbedderPolicy: false,
      referrerPolicy: 'strict-origin-when-cross-origin',
    }),
  );

  app.use('/api/*', async (c, next) => {
    if (!general(ipOf(c))) throw new PublicError(429, 'rate_limited', 'Too many requests. Slow down a little.');
    c.header('Cache-Control', 'no-store');
    await next();
  });

  app.get('/api/health', (c) => c.json({ movies: !!tmdb, places: !!places, chat: !!chat, accounts: !!accounts }));

  app.get('/api/watch/providers', async (c) => {
    if (!tmdb) throw notConfigured('Movie & series search');
    const region = parse(z.enum(REGION_CODES), c.req.query('region') ?? 'IN');
    return c.json({ region, providers: await tmdb.providers(region) });
  });

  app.post('/api/watch/discover', bodyLimit({ maxSize: 20_000 }), async (c) => {
    if (!tmdb) throw notConfigured('Movie & series search');
    const body = parse(Schemas.discover, await jsonBody(c));
    const certs = regionConfig(body.region).certifications;
    const certifications = body.filters.age === 'kids' ? certs.kids : body.filters.age === 'teens' ? certs.teens : undefined;
    return c.json(await tmdb.discover(body.filters, { region: body.region, providerIds: body.providerIds, certifications, page: body.page }));
  });

  app.get('/api/watch/search', async (c) => {
    if (!tmdb) throw notConfigured('Movie & series search');
    const q = parse(z.string().trim().min(2).max(100), c.req.query('q') ?? '');
    return c.json({ results: await tmdb.search(q) });
  });

  app.get('/api/watch/title/:media/:id', async (c) => {
    if (!tmdb) throw notConfigured('Movie & series search');
    const q = parse(Schemas.title, { media: c.req.param('media'), id: c.req.param('id'), region: c.req.query('region') ?? 'IN' });
    // Links are a bonus: if that service fails or the hourly cap is reached, the details still come
    // back and the app falls back to a search link.
    // links=0: the app is only refreshing saved data, so don't spend a lookup.
    const askLinks = links !== null && c.req.query('links') !== '0' && linksTotal('all');
    const [details, direct] = await Promise.all([
      tmdb.details(q.media, q.id, q.region),
      askLinks
        ? links.links(q.media, q.id, q.region).catch((err: unknown) => {
            console.warn('Streaming links failed:', err instanceof Error ? err.message : err);
            return undefined;
          })
        : undefined,
    ]);
    return c.json(direct ? { ...details, links: direct } : details);
  });

  app.get('/api/meals/search', async (c) => {
    if (!meals) throw notConfigured('Recipe search');
    const q = parse(z.string().trim().min(2).max(100), c.req.query('q') ?? '');
    return c.json({ results: await meals.search(q) });
  });

  app.get('/api/meals/area/:country', async (c) => {
    if (!meals) throw notConfigured('Recipe search');
    const country = c.req.param('country');
    if (!WORLD_CUISINES.some((w) => w.country === country)) throw new PublicError(400, 'invalid_request', 'Not a cuisine Sparkie knows.');
    return c.json({ results: await meals.byCountry(country) });
  });

  app.get('/api/meals/:id', async (c) => {
    if (!meals) throw notConfigured('Recipe search');
    const id = parse(z.string().regex(/^\d{1,10}$/, 'Not a recipe id'), c.req.param('id'));
    const meal = await meals.meal(id);
    if (!meal) throw new PublicError(404, 'not_found', 'That recipe wasn’t found.');
    return c.json(meal);
  });

  app.post('/api/restaurants/search', bodyLimit({ maxSize: 5_000 }), async (c) => {
    if (!places) throw notConfigured('Restaurant search');
    const body = parse(Schemas.restaurants, await jsonBody(c));
    if (!placesLimit(ipOf(c))) throw new PublicError(429, 'rate_limited', 'Too many restaurant searches this hour. Try again later.');
    if (!placesTotal('all')) throw new PublicError(429, 'rate_limited', 'Restaurant search is very busy right now. Try again later.');
    const near = body.lat !== undefined && body.lng !== undefined ? { lat: body.lat, lng: body.lng } : undefined;
    const query = body.area ? `${body.dish} restaurant in ${body.area}` : `${body.dish} restaurant`;
    return c.json({ results: await places.search(query, near), source: 'Google Maps' });
  });

  app.post('/api/chat', bodyLimit({ maxSize: 60_000 }), async (c) => {
    if (!chat) throw notConfigured('The chat helper');
    const body = parse(Schemas.chat, await jsonBody(c));
    if (!chatLimit(ipOf(c))) throw new PublicError(429, 'rate_limited', 'That’s a lot of chatting for one hour. Try again later.');
    if (!chatTotal('all')) throw new PublicError(429, 'rate_limited', 'The chat helper is very busy right now. Try again later.');
    return c.json(await chat.chat(body.messages, body.candidates));
  });

  // Deletes the caller's own account. The token is the browser's Supabase access token; no cookies, so no CSRF.
  app.delete('/api/account', async (c) => {
    if (!accounts) throw notConfigured('Account deletion');
    const token = /^Bearer (\S+)$/.exec(c.req.header('authorization') ?? '')?.[1];
    if (!token) throw new PublicError(401, 'unauthorized', 'Sign in first.');
    if (!deleteLimit(ipOf(c))) throw new PublicError(429, 'rate_limited', 'Too many tries this hour. Try again later.');
    await accounts.deleteAccount(token);
    return c.json({ deleted: true });
  });

  app.all('/api/*', (c) => c.json({ error: 'Not found', code: 'not_found' }, 404));

  app.onError((err, c) => {
    if (err instanceof PublicError) return c.json({ error: err.message, code: err.code }, err.status);
    // Errors Hono raises itself (e.g. 413 from bodyLimit) keep their own status instead of becoming a 500.
    if (err instanceof HTTPException) return c.json({ error: err.message || 'Request rejected.', code: `http_${err.status}` }, err.status);
    console.error(err);
    return c.json({ error: 'Something went wrong on the server.', code: 'internal' }, 500);
  });

  return app;
}
