// Starts the API server. When a production build exists (dist/), it also serves the app.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { createApp } from './app.ts';
import { readEnv } from './env.ts';

const env = readEnv();
// `--dev`: API only, on API_PORT (Vite serves the app on its own port and proxies /api here).
const dev = process.argv.includes('--dev');
const port = dev ? Number(process.env.API_PORT) || 8787 : env.port;
const DIST = './dist';
const hasBuild = !dev && existsSync(`${DIST}/index.html`);

// Allow the inline theme script in index.html under the Content-Security-Policy.
const scriptHashes = hasBuild
  ? [...readFileSync(`${DIST}/index.html`, 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `sha256-${createHash('sha256').update(m[1]!).digest('base64')}`)
  : [];

const app = createApp(env, { scriptHashes });

if (hasBuild) {
  const noCache = /(?:^|\/)(?:index\.html|sw\.js|workbox-[^/]*\.js|registerSW\.js|manifest\.webmanifest)$/;
  app.use(
    '/*',
    serveStatic({
      root: DIST,
      onFound: (filePath, c) => {
        const path = filePath.replaceAll('\\', '/'); // Windows paths
        if (noCache.test(path)) c.header('Cache-Control', 'no-cache');
        else if (path.includes('/assets/')) c.header('Cache-Control', 'public, max-age=31536000, immutable');
        else c.header('Cache-Control', 'public, max-age=86400');
      },
    }),
  );
  // A missing code file (e.g. from before a deploy) must fail as a 404, not load the HTML page as code.
  app.get('/assets/*', (c) => c.notFound());
  // Client-side routes (e.g. /cook/recipe/masala-dosa) get the app shell.
  app.get('*', serveStatic({ path: `${DIST}/index.html`, onFound: (_p, c) => c.header('Cache-Control', 'no-cache') }));
}

serve({ fetch: app.fetch, port }, (info) => {
  const on = (b: boolean) => (b ? 'on' : 'off (not configured)');
  console.log(`Sparkie API on http://localhost:${info.port}${hasBuild ? ' (serving dist/)' : ''}`);
  console.log(`  movies: ${on(!!env.tmdb)} · direct watch links: ${on(!!env.streamingLinks)} · restaurants: ${on(!!env.places)} · chat helper: ${on(!!env.gemini)} · account deletion: ${on(!!env.accounts)}`);
});
