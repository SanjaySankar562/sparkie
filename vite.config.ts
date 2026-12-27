/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const DAY = 60 * 60 * 24;

/** Preloads the two Latin font files, so text doesn't re-flow when they arrive (the page would jump). */
function preloadFonts(): Plugin {
  return {
    name: 'sparkie-preload-fonts',
    transformIndexHtml(html, ctx) {
      const fonts = Object.keys(ctx.bundle ?? {}).filter((f) => /\/(inter|bricolage-grotesque)-latin-wght-normal-[\w-]+\.woff2$/.test(f));
      return { html, tags: fonts.map((f) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${f}`, crossorigin: '' }, injectTo: 'head' as const })) };
    },
  };
}
// In development the API server runs separately (npm run dev starts both).
const API = `http://localhost:${process.env.API_PORT || 8787}`;

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const cloudSync = Boolean(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY);
  return {
    plugins: [
      react(),
      tailwindcss(),
      preloadFonts(),
      VitePWA({
        registerType: 'prompt',
        injectRegister: false,
        pwaAssets: {
          image: 'public/logo.svg',
          // Same sizes as the 'minimal-2023' preset. The home-screen icons get the logo's navy
          // background; the favicon stays transparent.
          preset: {
            transparent: { sizes: [64, 192, 512], favicons: [[48, 'favicon.ico']] },
            maskable: { sizes: [512], resizeOptions: { background: '#11142a' } },
            apple: { sizes: [180], resizeOptions: { background: '#11142a' } },
          },
          overrideManifestIcons: true,
        },
        manifest: {
          name: 'Sparkie — what to cook, order or watch',
          short_name: 'Sparkie',
          description: 'Spin a wheel to decide what to cook, what to order and what to watch.',
          theme_color: '#11142a',
          background_color: '#11142a',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          categories: ['food', 'entertainment', 'lifestyle'],
          shortcuts: [
            { name: 'Cook', url: '/cook' },
            { name: 'Order', url: '/order' },
            { name: 'Watch', url: '/watch' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,webmanifest}'],
          // Not worth downloading up front: font subsets for scripts the interface doesn't use (the
          // browser still fetches them if a movie title needs one), and the accounts library when
          // accounts aren't set up.
          globIgnores: ['**/og-image.png', '**/*-cyrillic*.woff2', '**/*-greek*.woff2', '**/*-vietnamese*.woff2', ...(cloudSync ? [] : ['**/supabase-*.js'])],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
          runtimeCaching: [
            {
              urlPattern: ({ url }) => url.hostname === 'upload.wikimedia.org' || url.hostname === 'thumb.wikimedia.org',
              handler: 'CacheFirst',
              options: {
                cacheName: 'dish-photos',
                expiration: { maxEntries: 400, maxAgeSeconds: 60 * DAY },
                // Only readable (CORS) copies: an opaque one counts as ~7 MB against storage in Chrome.
                cacheableResponse: { statuses: [200] },
              },
            },
            {
              urlPattern: ({ url }) => url.hostname === 'en.wikipedia.org' && url.pathname === '/w/api.php',
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'dish-photo-lookups',
                expiration: { maxEntries: 400, maxAgeSeconds: 60 * DAY },
              },
            },
            {
              urlPattern: ({ url }) => url.hostname === 'image.tmdb.org',
              handler: 'CacheFirst',
              options: {
                cacheName: 'posters',
                expiration: { maxEntries: 300, maxAgeSeconds: 30 * DAY },
                cacheableResponse: { statuses: [200] },
              },
            },
          ],
        },
      }),
    ],
    build: {
      // Supabase gets a fixed chunk name, so the offline download can leave it out (above). tslib,
      // which Supabase shares with other libraries, gets its own chunk so pages don't load Supabase for it.
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'tslib', test: /node_modules[\\/]tslib[\\/]/, priority: 1 },
              { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ },
            ],
          },
        },
      },
    },
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      port: 5173,
      proxy: { '/api': API },
    },
    preview: {
      proxy: { '/api': API },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.ts'],
    },
  };
});
