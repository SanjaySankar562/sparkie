// Talks to Sparkie's own API server (/api/*). API keys live on that server, never here.

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
  /** The signed-in user's Supabase access token, for the routes that act on their account. */
  token?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export async function api<T>(path: string, { method = 'GET', body, token, signal, timeoutMs = 15000 }: RequestOptions = {}): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ApiError('You’re offline. This needs an internet connection.', 0, 'offline');
  }
  const timeout = AbortSignal.timeout(timeoutMs);
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (err) {
    if (signal?.aborted) throw err;
    if (timeout.aborted) throw new ApiError('The request took too long. Please try again.', 0, 'timeout');
    throw new ApiError('Couldn’t reach the Sparkie server.', 0, 'network');
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // Not JSON (e.g. an HTML error page from a proxy).
  }
  if (!res.ok) {
    const e = (data ?? {}) as { error?: string; code?: string };
    throw new ApiError(e.error ?? `Request failed (${res.status}).`, res.status, e.code ?? 'http_error');
  }
  if (data === null) throw new ApiError('The server sent an unexpected response.', res.status, 'bad_response');
  return data as T;
}

export interface Health {
  /** The API server answered at all (false on static hosting without the server). */
  server: boolean;
  movies: boolean;
  places: boolean;
  chat: boolean;
  /** The server can delete a whole account (not only its synced data). */
  accounts: boolean;
}

const NO_SERVER: Health = { server: false, movies: false, places: false, chat: false, accounts: false };
let healthCache: Promise<Health> | null = null;

export function fetchHealth(force = false): Promise<Health> {
  if (!healthCache || force) {
    healthCache = api<Omit<Health, 'server'>>('/api/health', { timeoutMs: 6000 })
      .then((h) => ({ server: true, movies: !!h.movies, places: !!h.places, chat: !!h.chat, accounts: !!h.accounts }))
      .catch(() => {
        healthCache = null; // retry next time (e.g. after coming back online)
        return NO_SERVER;
      });
  }
  return healthCache;
}
