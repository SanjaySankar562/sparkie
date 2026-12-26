// Server configuration from environment variables. Every integration is optional:
// a missing key turns that feature off (the API answers 503 `not_configured`).

export interface ServerEnv {
  port: number;
  /** TMDB: v4 read token (preferred) or v3 API key. */
  tmdb: { readToken?: string; apiKey?: string } | null;
  places: { apiKey: string } | null;
  /** Streaming Availability API: direct links to the picked title on each service. */
  streamingLinks: { apiKey: string } | null;
  /** Google Gemini: the chat helper. */
  gemini: { apiKey: string } | null;
  /** TheMealDB: the free test key "1" unless MEALDB_API_KEY is set (a paid key, for an app-store release). */
  mealdbKey: string;
  /** Supabase admin access, only for deleting accounts. Needs the project URL and its secret key. */
  accounts: { url: string; secretKey: string } | null;
  /** Trust X-Forwarded-For for client IPs (only behind a proxy you control). */
  trustProxy: boolean;
  /** A header your host sets to the visitor's IP (Render: True-Client-Ip). Wins over X-Forwarded-For. */
  clientIpHeader?: string;
  /** Extra origins the browser may connect to (the Supabase project, if any). */
  connectOrigins: string[];
}

const blank = (v: string | undefined) => (v && v.trim() ? v.trim() : undefined);

/**
 * A key value, or undefined. Node doesn't expand `${NAME}` in .env files, so a line like
 * `TMDB_READ_TOKEN=${TMDB_READ_TOKEN}` arrives as that literal text. A variable set in the
 * system wins over .env, so this only happens when the system variable isn't visible to the
 * server (for example, VS Code was opened before the variable was set). Treat it as missing.
 */
function key(name: string, e: NodeJS.ProcessEnv): string | undefined {
  const v = blank(e[name]);
  if (v?.startsWith('${')) {
    console.warn(`${name} is set to "${v}" in .env, but that variable isn't visible to the server. Restart VS Code (or your terminal) after setting it, or paste the key into .env.`);
    return undefined;
  }
  return v;
}

export function readEnv(e: NodeJS.ProcessEnv = process.env): ServerEnv {
  const tmdbToken = key('TMDB_READ_TOKEN', e);
  const tmdbKey = key('TMDB_API_KEY', e);
  const placesKey = key('GOOGLE_PLACES_API_KEY', e);
  const linksKey = key('STREAMING_AVAILABILITY_API_KEY', e);
  const geminiKey = key('SPARKIE_GEMINI_API', e);
  const supabase = blank(e.VITE_SUPABASE_URL);
  const supabaseSecret = key('SUPABASE_SECRET_KEY', e);
  return {
    port: Number(e.PORT) || 8787,
    tmdb: tmdbToken || tmdbKey ? { readToken: tmdbToken, apiKey: tmdbKey } : null,
    places: placesKey ? { apiKey: placesKey } : null,
    streamingLinks: linksKey ? { apiKey: linksKey } : null,
    gemini: geminiKey ? { apiKey: geminiKey } : null,
    mealdbKey: key("MEALDB_API_KEY", e) ?? "1",
    accounts: supabase && supabaseSecret ? { url: supabase, secretKey: supabaseSecret } : null,
    trustProxy: blank(e.TRUST_PROXY) === 'true',
    clientIpHeader: blank(e.CLIENT_IP_HEADER),
    connectOrigins: supabase ? [new URL(supabase).origin] : [],
  };
}
