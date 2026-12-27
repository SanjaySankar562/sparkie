# Sparkie

Mobile-first PWA that picks what to cook, order or watch. README.md has features, setup, env vars and deploy notes.

## Commands

- `npm run dev`: Vite (5173) and the API server (8787) together
- `npm test`: Vitest, 20 files and 180 tests, all passing
- Windows: run tests from an uppercase drive path (`D:\...`, as PowerShell gives). From a lowercase one (Git Bash `cd /d/...` gives `d:\...`) Vitest loads itself twice and every file fails with "failed to find the current suite".
- `npm run typecheck`, `npm run build`, `npm start` (production server serving `dist/`)

## Conventions

- Vite 8 + React 19 + TypeScript (strict), Tailwind 4, radix-ui, motion, zustand. Server: Hono on Node ≥22.18 type-stripping.
- Server code and any `src/` file it imports: erasable TypeScript only, explicit `.ts` imports, no `@/` alias.
- Keys stay on the server. Never present sample data as live (the built-in movie list, typical order prices).
- `useEffect` bodies need braces: newer Chrome returns a Promise from `scrollIntoView`, and an arrow that returns it crashes React ("destroy is not a function").
- Every external integration is optional and must fail with a clear "not configured" state.
- UI rules (2026-12-27): every text colour passes 4.5:1 on every surface (light Cook accent is `#c2410c`, Order `#be123c`; checked with a contrast script, not by eye). Coloured buttons use `shadow-accent`/`shadow-accent-lg` (`index.css`), so a shadow takes its element's colour. Pages share one left edge (no `mx-auto` on page containers) with `px-4 md:px-8`. Each page sets its own `<title>` (React 19 hoists it). Heights use `svh`, not `dvh`, so nothing jumps when the phone's address bar slides. The link-preview image is `public/og-image.png`, its URL in `index.html` is absolute: change it if the site moves.
- Text boxes and selects use 16px text on phones (`text-base sm:text-sm`): iPhones zoom the page into smaller ones.
- `.claude/skills/` holds five of Vercel's agent skills (web-design-guidelines, react-best-practices, composition-patterns, react-view-transitions, writing-guidelines), copied 2026-12-27; see its README. Their Next.js and Vercel-docs rules don't apply here, and Sparkie keeps sentence case where web-design-guidelines asks for Title Case.

## State (2026-12-12)

- The picker is a vertical drum (`src/components/wheel-picker/`). The winner is chosen before the animation runs; the drum rolls to it, in the direction it was pushed (the Pick button rolls it up). Spin sounds and confetti: `src/utils/celebrate.ts`.
- Photo recognition was removed (2026-12-11).
- Search (`/search`, `src/services/search/search.ts`, added 2026-12-12) covers Cook and Order dishes, and since 2026-12-14 films and series too (`GET /api/watch/search`, TMDB `/search/multi`). A title opens on Watch through the navigation state (`{ title }`). Every typed word must match: names forgive one or two typos, ingredients and cuisines must match the start of a word (typos there gave "millet" → "fillet").
- The Cook catalog (`src/services/recipes/catalog.ts`) has 153 dishes. 25 were added on 2026-12-12 (millet, regional and Bengali dishes, plus a new `bengali` cuisine), all checked in the browser.
- Every recipe's steps and description are written for Sparkie. Never copy recipe text from cookbooks or recipe sites, even free ones: dish names and ingredient lists may be used as reference only.
- A new dish's `wiki` title must be the exact English Wikipedia article (for example `Machher jhol` and `Solkadhi`, not their common spellings), or the photo is missing.
- Filters were cut down on 2026-12-18. Cook: no occasion section; categories are only breakfast, lunch, dinner, snacks, desserts, drinks (`COOK_CATEGORIES`); snack types are street, fried, baked, party, quick (`COOK_SNACK_TYPES`). Order: one budget, a max per person (`budgetMax`); no minimum, whole-order mode, meal size, sweet or savoury, or group. Watch: no country choice. No panel has "Allow repeats". Country and repeats live in You → Settings. Old saves and cloud copies are cleaned on load by `cookFiltersFrom` and `orderFiltersFrom`, so a removed choice can't narrow the wheel unseen. Recipes and order items keep their data for these fields.
- Tapping "Use my ingredients" on Cook focuses the ingredients box (`holdKeyboard` in `CookPage.tsx` keeps the iPhone keyboard up until the box appears). Checked in headless Chrome only, not on a real phone.
- The cooking plan labels the picked dish by its kind (Main, Snack, Dessert, Drink), not always "Main" (`src/features/cook/MealPlanView.tsx`).
- Cloud sync merges with the cloud copy before uploading (`src/services/storage/merge.ts`). Never tested against a live Supabase project.
- The service worker has never been tested in a real install.

## Open items

- Deploy: GitHub (private repo) + Render (`render.yaml`, free plan). Keys live only in Render's dashboard. On Render, rate limits key on `True-Client-Ip` (`CLIENT_IP_HEADER`), because sources disagree on where Render puts the visitor in `X-Forwarded-For`. Commits use the repo-local identity `SanjaySankar562` with GitHub's private no-reply address (never the personal Gmail); commits before 2026-12-14 show `Sparkie dev <sparkie-dev@noreply.invalid>`.

- Watch data comes from TMDB (tried Watchmode on 2026-12-11; its India data was far thinner, so it was removed). TMDB's free key is non-commercial: a commercial launch needs a TMDB agreement.
- TMDB attribution is done (2026-12-12): TMDB's official "Alt short (blue)" logo (`public/tmdb-logo.svg`) and its current notice text, in `src/features/watch/TmdbCredit.tsx`. It is shown on the Watch page and in a Credits card in Settings. TMDB requires the logo to stay smaller than Sparkie's own.
- Privacy page: `/privacy` (`src/features/privacy/PrivacyPage.tsx`), linked from the chat notice, the sign-in form and Settings → Your data. It describes what the code does today. Update it whenever a feature starts sending data somewhere new.
- Before a public launch: set `CONTACT_EMAIL` in `PrivacyPage.tsx` (empty now, so the page says no contact was added yet). With `SUPABASE_SECRET_KEY` on the server, Settings shows "Delete my account" (`DELETE /api/account`): the server checks the user's access token with Supabase, then deletes that user, and the `user_state` row goes with it by cascade. Without the key the button is "Delete my cloud data" and the email stays in Supabase. Neither path has been run against a live Supabase project. Also still needed: a test on a real phone.
- Google Places terms: saved restaurants keep only Google's place id, the dish they were found for and the date (`FavoriteRestaurant` in `src/services/storage/store.ts`); never store a place's name, address or rating. The saved list opens each place in Google Maps by its id.
- TMDB terms (6-month limit on stored data): at each app start, saved TMDB titles older than 150 days are re-fetched, oldest first, 20 at a time (`src/services/streaming/refreshWatchlist.ts`, with `links=0` so no link lookup is spent). Past 182 days, a title that can't be refreshed (no key, or gone from TMDB) keeps only its name and year and waits another 150 days. Offline, rate-limited or TMDB-outage runs change nothing.
- Direct watch links (Streaming Availability API) are coded and tested against fake responses only: no key yet. All visitors together get at most 40 link lookups an hour (`LINKS_TOTAL_PER_HOUR` in `server/app.ts`), because the free plan is 1,000 a month. Check its terms for attribution before launch.
- On /watch the chat picks only from the titles on the Watch wheel (`setWatchPool` in `src/services/chat/candidates.ts`); candidate ids turn `tmdb:movie:5` into `tmdb-movie-5`. A title or dish the person names that isn't a candidate comes back as `search` (title only). The chat then shows the top 3 dishes and top 3 films or series Search finds for it (`Found` in `ChatBubble.tsx`, `src/features/search/useTitleSearch.ts`), plus a link to `/search?q=`; the bot must never claim a page has it.
- TheMealDB (added 2026-12-26, `server/adapters/mealdb.ts`, `GET /api/meals/search` and `/api/meals/:id`): only when Sparkie's own dishes have no match, Search and the chat show its recipes, which open on `/cook/meal/:id` (`MealDbPage.tsx`) with their text, a credit linking to TheMealDB and a note that diet and allergens aren't checked. This is the one place outside recipe text appears, live and credited; it is never copied into the catalog. Uses the test key `1` unless `MEALDB_API_KEY` is set: TheMealDB's terms want the paid key for an app-store release (needed before a Play Store TWA). Video and source links are passed only if http(s).
- World dishes (2026-12-27): a switch on Cook (`?world=Italian`, `src/features/cook/WorldMode.tsx`) spins over one TheMealDB cuisine (`GET /api/meals/area/:country`). TheMealDB's cuisine filter takes the country name ("India" works, "Indian" finds nothing), so `WORLD_CUISINES` in `src/services/meals/types.ts` pairs each label with its country; it lists the 63 of 195 that had dishes on 2026-12-27, and the server refuses any other. Wheel and history ids are `mealdb-<id>`.
- Animations (2026-12-27), all off under prefers-reduced-motion: toggle squash (`Switch`), hold to confirm (`HoldButton`, for Clear history, Clear all ingredients, Reset everything and Delete account; a bare click from a screen reader asks in a dialog), the Pick button that leans to the cursor on desktop and turns into the spin's progress bar (`PickButton`), tab pill glide (`GlidePill`: You tabs, bottom bar), skeleton handoff (`.skeleton` / `.reveal`: Search, TheMealDB recipe page), suggestion lists that grow from their box (`.menu-in`), the header search icon unrolling into the Search box (a view transition), and the liquid heart on Save buttons (`LiquidHeart`). Checked in headless Chrome only.
- Voice input (`src/components/shared/VoiceButton.tsx`, Web Speech API) is in Search and the chat. It was checked in desktop Chrome only (button shown, no real speech test).
- Suggestion boxes use `src/components/ui/SuggestInput.tsx`, not `<datalist>`: the browser placed the datalist away from the box on phones.
- The chat helper (Gemini, `src/features/chat/`) works with a real key (`SPARKIE_GEMINI_API`, a Windows user env var), tested live on 2026-12-11. The panel was checked in the browser on 2026-12-12: replies, pick cards, and links to Cook recipes and Order picks all work. Each dish's line for the bot lists its main ingredients (no spices or staples) within 160 characters (`src/services/chat/candidates.ts`). Ingredient names are the words the bot matches, so the millet flours are named "(sorghum millet)" and "(pearl millet)". On Gemini's free tier Google may use the chats; a public launch needs the paid tier or the notice kept.
