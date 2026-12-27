# Sparkie

Spin a wheel to decide what to **cook**, what to **order** and what to **watch**. A mobile-first, installable web app (PWA) with a small Node API server that keeps every third-party key off the browser.

**Try it:** https://sparkie-3s4z.onrender.com (free hosting: the first visit after a quiet spell can take up to a minute to wake the server).

<p>
  <img src="docs/screenshots/cook.png" width="200" alt="The Cook wheel, landing on Tomato Bruschetta">
  <img src="docs/screenshots/recipe.png" width="200" alt="A Masala Dosa recipe: ingredients for 2 people, grouped by aisle">
  <img src="docs/screenshots/watch.png" width="200" alt="The Watch wheel with titles streaming in India">
  <img src="docs/screenshots/chat.png" width="200" alt="Ask Sparkie suggesting Home Alone, The Simpsons and Bad Day for something light and funny">
</p>

- **Cook:** over 150 hand-written recipes, plus snacks, side dishes and drinks. Filters for kind of food, cuisine (including Tamil, Kerala, Andhra and more), diet, time, difficulty, budget, equipment, spice and style. Quantities scale to the number of people. "Complete your meal" suggests sides with a reason for each and builds one combined ingredient list and cooking schedule. "Use my ingredients" ranks dishes by what you have. When no filter but cuisine and kind of food is on and TheMealDB has that cuisine too (Italian, Thai…), its dishes join the wheel, marked 🌍 (diet, allergens and kind of food not checked).
- **Order:** a wheel over typical dishes you can order. Set a budget per person. Add-ons come with a combined estimate. Links to Swiggy, Zomato and Google Maps, and optional nearby restaurants with real Google ratings.
- **Suits the moment:** Cook and Order open with the kind of food for the time already chosen (breakfast in the morning, snacks at tea time, and so on), with an Undo, unless you saved your own default. Watch leans towards films at the weekend and series late on weeknights (device clock). Settings has a switch to turn it off.
- **Watch:** movies and series from TMDB, limited to the streaming services you choose in your country (India, US, UK). Filters for type, genre, mood, language, country of origin, year, minimum TMDB rating, runtime and age rating (movies only). Streaming availability is JustWatch data through TMDB. Without TMDB it falls back to a clearly labelled built-in list.
- **Search:** for when you already have a rough idea. Finds Cook and Order dishes by part of the name, a main ingredient or a cuisine, and forgives small typos in dish names (works offline). With TMDB set up it also finds films and series by name, which open on the Watch page. When no Sparkie dish matches, it also looks the name up on TheMealDB and opens those recipes with a credit (the chat does the same).
- **Voice input:** a mic button in Search and in the chat, using the browser's own speech recognition (Chrome sends the audio to Google, Safari to Apple). Hidden in browsers without it, such as Firefox.
- **Spin:** the drum rolls for about 6.5 seconds and crawls over the last rows. Spin ticks and a win jingle are made in the browser with Web Audio (turn them off under You → Settings → Sound effects). Confetti flies when a result lands, unless the device asks for reduced motion.
- **You:** favourites, watchlist, shopping list, kitchen inventory, history, diet and cuisine defaults, "never suggest" exclusions, theme, install, export and reset. Guest mode by default, with optional accounts and sync through Supabase.

## What is live and what is sample data

| Feature | Data source | Without configuration |
|---|---|---|
| Recipes, sides, pairings, order dishes | Hand-written catalogue in `src/services` | Always works, offline too |
| Dish photos | Wikipedia page images (representative, not of the exact recipe) | Emoji placeholder |
| Prices for dishes to order | Typical ₹ ranges, labelled "estimate, not a live price" | Same |
| Movies, ratings, streaming availability | TMDB (`TMDB_READ_TOKEN`) | Built-in list of ~50 titles, marked "availability not verified" |
| Direct "Watch on" links to the title | Streaming Availability API (`STREAMING_AVAILABILITY_API_KEY`) | A search for the title on the service where its search link format is known, else the service's home page |
| Nearby restaurants, ratings, open now | Google Places API (`GOOGLE_PLACES_API_KEY`) | Hidden; links to search Swiggy, Zomato and Maps instead |
| Chat helper ("Ask Sparkie" button) | Google Gemini (`SPARKIE_GEMINI_API`), choosing only from the catalogue above | The chat panel says it isn't set up |
| Swiggy and Zomato | Search links only. Neither offers a public ordering API, so the app never shows their prices, ratings or delivery times. | Same |
| Accounts and sync | Supabase (`VITE_SUPABASE_*`) | Guest mode; data stays in the browser |

## Requirements

- Node.js **22.18 or newer**. The server is TypeScript run directly by Node, with no build step.
- npm 10+

## Run it locally

```bash
npm install
cp .env.example .env      # optional: every key is optional
npm run dev
```

Open http://localhost:5173. `npm run dev` starts Vite on port 5173 and the API on `API_PORT` (default 8787); Vite forwards `/api` to the API.

The app runs fully without any keys. Each integration turns on when its key is set; restart `npm run dev` after editing `.env`.

## Environment variables

Server-side values stay on the server. Only `VITE_*` values are built into the browser bundle.

| Variable | Used by | Purpose |
|---|---|---|
| `PORT` | `npm start` | Port for the production server (API and built app). Default 8787. |
| `API_PORT` | `npm run dev` | Port for the API during development. Default 8787. |
| `TRUST_PROXY` | server | `true` only behind a reverse proxy you control, so per-IP rate limits read `X-Forwarded-For`. |
| `CLIENT_IP_HEADER` | server | A header your host sets to the visitor's IP, read before `X-Forwarded-For`. On Render: `true-client-ip`. Only set it if the host overwrites that header. |
| `TMDB_READ_TOKEN` or `TMDB_API_KEY` | server | Movies and series (v4 read token preferred). |
| `MEALDB_API_KEY` | server | Optional. TheMealDB key; without it the free test key `1` is used. TheMealDB asks for its paid key ($10 lifetime) for a public app-store release. |
| `STREAMING_AVAILABILITY_API_KEY` | server | Direct links to the picked title on each streaming service. |
| `GOOGLE_PLACES_API_KEY` | server | Nearby restaurant search. |
| `SPARKIE_GEMINI_API` | server | The chat helper. |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | browser and server | Optional accounts and cloud sync. The anon key is public by design. |
| `SUPABASE_SECRET_KEY` | server | Optional. Lets "Delete my account" remove the whole account, email included. An admin key: never give it a `VITE_` name. |

## Setting up the integrations

### Movies and series (TMDB and JustWatch)

1. Create a free TMDB account, then request an API key at https://www.themoviedb.org/settings/api. Any URL works for "application URL"; no live site is needed.
2. Copy the "API Read Access Token" into `TMDB_READ_TOKEN`, in `.env` or as a system environment variable. A system variable wins over `.env`. Node doesn't expand `${...}` in `.env`, so `TMDB_READ_TOKEN=${TMDB_READ_TOKEN}` only works when the system variable is visible to the server (restart VS Code or the terminal after setting it); otherwise the server logs a warning and Watch uses the built-in list.

Streaming availability is JustWatch data that TMDB passes on; the Watch page credits both. Some networks drop connections to TMDB now and then, so the server retries a request once when the connection is cut. TMDB's free key is for non-commercial use; a commercial app needs a TMDB agreement.

### Direct watch links (Streaming Availability API)

TMDB says where a title is streaming but gives no link to it, so "Watch on" can't open the title by itself. Optionally:

1. Get a free key at https://developers.movieofthenight.com/ (1,000 requests a month, no card needed).
2. Put it in `STREAMING_AVAILABILITY_API_KEY`, the same way as the TMDB token.

The server asks for links only for the title you picked, keeps them for a day, and uses only subscription and free options. If the key is missing, the quota is used up or the service fails, the details still load: "Watch on" then opens a search for the title on Netflix, Prime Video, Apple TV, ZEE5, Sun NXT and BBC iPlayer, or the home page of other services (their search link formats aren't confirmed).

### Restaurants (Google Places)

1. In Google Cloud, enable **Places API (New)** and create an API key.
2. Restrict the key to Places API (New). Because it is used only from your server, also restrict it by IP if your host has a fixed IP.
3. Set `GOOGLE_PLACES_API_KEY`.

Google bills Text Search per request. Set a quota or budget alert in Google Cloud. The app searches only when the user taps "Find restaurants", limits each IP to 60 searches an hour, and rounds device coordinates to about 1 km before sending them.

### Chat helper (Google Gemini)

The round button in the corner opens a chat that suggests dishes to cook or order, or, on the Watch page, a title from the Watch wheel.

1. Get a key at https://aistudio.google.com/api-keys.
2. Put it in `SPARKIE_GEMINI_API`, the same way as the TMDB token.

The browser sends the conversation (the last 12 messages) and Sparkie's own dishes, minus the person's exclusions. On the Watch page it sends the titles on the Watch wheel instead, so every pick streams on the person's services and fits their filters. The model is `gemini-3.5-flash-lite`, and the server throws away any suggestion that isn't one of those dishes, so it can't invent recipes or films. Conversations aren't stored anywhere. The server allows 30 messages an hour from each IP and 500 an hour in total.

**Privacy:** on Google's free tier, Google may use the requests to improve its products (paid tier: no). The chat panel tells people this. For a public launch, use the paid tier or keep that notice.

### Accounts and sync (Supabase)

1. Create a Supabase project.
2. Run `supabase/migrations/0001_user_state.sql` in the SQL editor, or use `supabase db push`. It creates one `user_state` row per user, with Row Level Security so each user can read and write only their own row.
3. Under Authentication → URL configuration, set the Site URL to your app's URL and add `<your-url>/you?tab=settings` to the redirect URLs.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then rebuild. These are built into the browser bundle.
5. Optional: set `SUPABASE_SECRET_KEY` on the server (Project Settings → API keys: a secret key, or the legacy service_role key). Settings then offers "Delete my account", which deletes the Supabase user and, through `on delete cascade`, its synced data. Without it the button deletes only the synced data and the email stays in Supabase.

Sign-in is an email magic link. Changes are synced 1.5 s after they happen. Before each upload the app reads the cloud copy: if only one side changed since this device last synced, that side wins (so removals stick); if both changed, the lists are combined and settings come from the newer copy, so nothing another device added is lost. In that case an item removed on just one side can come back. "Reset everything" while signed in signs you out first, so the cloud copy is kept. The device's location is never synced; the typed delivery area is synced only if "Remember my area" is on.

## Testing

```bash
npm run typecheck   # tsc -b: app, server and config projects
npm test            # vitest: 19 files, 174 tests
```

The tests cover:

- **Sync:** which copy wins when this device, the cloud, or both changed; lists merged by id without losing either side.
- **Picker:** winner chosen independently of the animation, repeat avoidance, duplicates, empty pools. Component tests spin the picker drum from the keyboard and by dragging it, with reduced motion, check that it stops with the announced winner in the centre row, and that options which stopped matching mid-spin are dropped before the next spin.
- **Recipes:** every filter, quantity scaling and unit rounding, catalogue integrity (unique ids, valid sides, diets consistent with ingredients).
- **Pairings and meals:** side suggestions respect diet and exclusions, merged ingredient lists, cooking schedule.
- **Ordering:** a per-person budget filter, add-ons and estimates.
- **Streaming:** TMDB discover parameters and regional platform matching.
- **API:** missing keys → 503 `not_configured`; invalid input → 400 before any paid call; 413 for oversized bodies; 429 rate limiting that a faked `X-Forwarded-For` can't get around; JSON 404s; CSP and `no-store` headers.
- **Adapters:** TMDB, Google Places and streaming-links response mapping, the TMDB retry and the links cache, checked against fake HTTP responses (no network, no keys).

## Production build and deployment

```bash
npm ci
npm run build       # type-checks, then builds the PWA into dist/
npm start           # serves dist/ and /api on $PORT
```

`npm start` runs one Node process. It serves the API, the built app, the SPA fallback for deep links, and the security headers. These include a strict Content-Security-Policy whose inline-script hashes are computed from `dist/index.html` at startup. `index.html`, `sw.js` and the manifest are sent with `no-cache`, so updates reach users; hashed files in `/assets/` are cached for a year.

Deploy to any host that runs a long-lived Node process (Render, Railway, Fly.io, a VM):

- Build command: `npm ci && npm run build`. Start command: `npm start`.
- Set the server variables in the host's settings. Set `VITE_SUPABASE_*` before the build.
- Serve over HTTPS; service workers and installation need it.
- Behind a load balancer or proxy that you control, set `TRUST_PROXY=true`. If the host sets its own client-IP header, set `CLIENT_IP_HEADER` to it instead.
- Render: `render.yaml` sets this up (free plan, Singapore, `CLIENT_IP_HEADER=true-client-ip`). Add the keys in Render's dashboard; they're marked `sync: false` so they never live in the repo.
- Rate limits are kept in memory for each process. With several instances, put a shared limit in front (for example at the proxy).

A static-only host (no Node) can serve `dist/`, but every keyed feature will report "not set up", because the keys must stay on a server.

## Project layout

```text
server/                 Hono API: env, routes, validation, rate limits, CSP
  adapters/             TMDB, streaming links, Google Places (each optional, injectable for tests)
src/
  app/                  router, providers, lazy routes
  components/           wheel-picker, filters, navigation, shared, ui
  features/             cook, order, watch, preferences (You), shared
  services/             recipes, ingredients, food-pairings, restaurants, streaming, storage, api
  hooks/ utils/ types/ styles/
supabase/migrations/    optional cloud sync schema with Row Level Security
```

## Offline behaviour

The service worker precaches the app shell, so after the first visit the app opens offline. Recipes, pairings, the meal planner, saved items, lists and preferences work offline, and previously viewed Wikipedia photos and posters come from cache. TMDB, restaurant search and sync need a connection. While offline, the app shows a banner, restaurant search is turned off, and Watch uses the built-in list. A sync that fails offline shows an error and is retried on your next change.

## Privacy

- Guest data lives in the browser's localStorage under `pickforme:v1`. Export or erase it from You → Settings.
- Device location is requested only when you tap "Use my location". It is kept in memory for the session and never stored.

## Credits and license

Built by [SanjaySankar562](https://github.com/SanjaySankar562) with Claude (Anthropic), through Claude Code, as co-author.

The code is under the [MIT License](LICENSE). The TMDB logo (`public/tmdb-logo.svg`) is TMDB's trademark and is not covered by it; it is used under TMDB's attribution rules. Dish photos are loaded from Wikipedia at run time and keep their own licenses.
