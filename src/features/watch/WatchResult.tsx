import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { BookmarkCheck, BookmarkPlus, ExternalLink, Info, Play, RotateCcw, Star } from 'lucide-react';
import { api, ApiError } from '@/services/api/client';
import { justWatchSearchUrl, platformForProvider, providerMatches, regionConfig, serviceSearchUrl, type StreamingPlatform } from '@/services/streaming/regions';
import type { ProviderOffer, WatchDetails, WatchTitle } from '@/services/streaming/types';
import { useStore } from '@/services/storage/store';
import { Button } from '@/components/ui/button';
import { Badge, Card, Notice, Spinner } from '@/components/ui/primitives';
import { formatMinutes, languageName } from '@/utils/format';
import { cn } from '@/utils/cn';
import { labelFor } from '@/features/shared/labels';
import { GENRE_OPTIONS } from './WatchFiltersPanel';

type DetailsState = { status: 'loading' } | { status: 'done'; details: WatchDetails } | { status: 'error'; message: string };

export function Poster({ title, className }: { title: WatchTitle; className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={cn('relative grid aspect-[2/3] shrink-0 place-items-center overflow-hidden rounded-2xl bg-surface-2', className)}>
      {title.poster && !failed ? (
        <img src={title.poster} crossOrigin="anonymous" alt={`Poster: ${title.title}`} className="size-full object-cover" loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <span className="text-5xl" aria-hidden>
          {title.media === 'tv' ? '📺' : '🎬'}
        </span>
      )}
    </div>
  );
}

function ProviderChip({ offer, platform }: { offer: ProviderOffer; platform?: StreamingPlatform }) {
  return (
    <li className={cn('flex items-center gap-2 rounded-xl border px-2 py-1.5 text-sm', platform ? 'border-accent/50 bg-accent-soft/40' : 'border-border')}>
      {offer.logo ? <img src={offer.logo} alt="" className="size-6 rounded-md" loading="lazy" /> : <span className="size-6 rounded-md bg-surface-2" aria-hidden />}
      {offer.name}
    </li>
  );
}

export function WatchResult({ title, onSpinAgain, spinning }: { title: WatchTitle; onSpinAgain: () => void; spinning: boolean }) {
  const regionCode = useStore((s) => s.settings.region);
  const watchlist = useStore((s) => s.watchlist);
  const toggleWatchlist = useStore((s) => s.toggleWatchlist);
  const region = regionConfig(regionCode);
  const [details, setDetails] = useState<DetailsState>({ status: 'loading' });
  const saved = watchlist.some((w) => w.title.id === title.id);

  useEffect(() => {
    if (title.source !== 'tmdb' || !title.tmdbId) return;
    const ctrl = new AbortController();
    setDetails({ status: 'loading' });
    api<WatchDetails>(`/api/watch/title/${title.media}/${title.tmdbId}?region=${region.code}`, { signal: ctrl.signal })
      .then((d) => setDetails({ status: 'done', details: d }))
      .catch((e: unknown) => !ctrl.signal.aborted && setDetails({ status: 'error', message: e instanceof ApiError ? e.message : 'Couldn’t load details.' }));
    return () => ctrl.abort();
  }, [title, region.code]);

  const d = details.status === 'done' ? details.details : null;
  // A service can be listed twice (e.g. Prime Video as subscription and with ads, same id): show it once.
  const streaming = d ? [...new Map([...d.availability.flatrate, ...d.availability.free, ...d.availability.ads].map((o) => [o.id, o])).values()] : [];
  const rentBuy = d ? [...new Map([...d.availability.rent, ...d.availability.buy].map((o) => [o.id, o])).values()] : [];
  const primary = streaming.map((o) => platformForProvider(region, o.name)).find((p): p is StreamingPlatform => !!p);
  // The title's own page on the service when we have it; otherwise a search for it there.
  const directUrl = primary && d?.links?.find((l) => providerMatches(primary, l.service))?.url;
  const watchUrl = primary ? (directUrl ?? serviceSearchUrl(region, primary, title.title)) : undefined;
  const allOptions = d?.availability.link ?? justWatchSearchUrl(region, title.title);
  const tmdbUrl = title.tmdbId ? `https://www.themoviedb.org/${title.media}/${title.tmdbId}` : null;

  const meta = [
    title.year,
    title.media === 'tv' ? 'Series' : 'Movie',
    languageName(title.language),
    d?.runtime ? formatMinutes(d.runtime) : null,
    d?.seasons ? `${d.seasons} season${d.seasons === 1 ? '' : 's'}${d.episodes ? ` · ${d.episodes} episodes` : ''}` : null,
    d?.episodeRuntime ? `~${d.episodeRuntime} min episodes` : null,
  ].filter(Boolean);

  return (
    <motion.div key={title.id} initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }}>
      <Card className="overflow-hidden ring-2 ring-accent/40">
        <div className="flex flex-col gap-5 p-5 sm:flex-row">
          <Poster title={title} className="w-32 self-center sm:w-40 sm:self-start" />
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <p className="mb-1 text-xs font-semibold tracking-wide text-accent uppercase">Tonight’s pick</p>
              <h2 className="text-2xl font-bold md:text-3xl">{title.title}</h2>
              <p className="mt-1 text-sm text-muted">{meta.join(' · ')}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {title.genres.map((g) => (
                <Badge key={g}>{labelFor(GENRE_OPTIONS, g)}</Badge>
              ))}
              {d?.certification && <Badge variant="outline">Rated {d.certification}</Badge>}
            </div>
            {title.rating && (
              <p className="flex items-center gap-1.5 text-sm">
                <Star className="size-4 fill-current text-amber-500" aria-hidden />
                <span className="font-semibold">{title.rating.value.toFixed(1)}</span>
                <span className="text-muted">
                  / 10 · TMDB user score ({title.rating.count.toLocaleString('en-IN')} votes)
                </span>
              </p>
            )}
            {title.overview && <p className="text-sm leading-relaxed">{title.overview}</p>}
          </div>
        </div>

        <div className="space-y-3 border-t border-border p-5">
          <h3 className="font-semibold">Where to watch in {region.name}</h3>
          {title.source === 'curated' ? (
            <Notice tone="warning" title="Availability not verified">
              This pick comes from Sparkie’s built-in list, which doesn’t know where it’s streaming. Check JustWatch for {region.name}.
            </Notice>
          ) : details.status === 'loading' ? (
            <p className="flex items-center gap-2 text-sm text-muted">
              <Spinner label="Loading" /> Checking streaming services…
            </p>
          ) : details.status === 'error' ? (
            <Notice tone="warning">{details.message}</Notice>
          ) : streaming.length ? (
            <ul className="flex flex-wrap gap-2">
              {streaming.map((o) => (
                <ProviderChip key={`${o.id}`} offer={o} platform={platformForProvider(region, o.name)} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Not on a subscription or free service in {region.name} right now.</p>
          )}
          {rentBuy.length > 0 && <p className="text-xs text-muted">Rent or buy: {rentBuy.map((o) => o.name).join(', ')}</p>}

          <div className="flex flex-wrap gap-2 pt-1">
            {primary && (
              <Button asChild>
                <a href={watchUrl} target="_blank" rel="noopener noreferrer">
                  <Play /> Watch on {primary.name}
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </Button>
            )}
            <Button asChild variant={primary ? 'outline' : 'primary'}>
              <a href={title.source === 'curated' ? justWatchSearchUrl(region, title.title) : allOptions} target="_blank" rel="noopener noreferrer">
                <ExternalLink /> {title.source === 'curated' ? 'Check on JustWatch' : 'All watch options'}
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </Button>
            <Button variant="outline" aria-pressed={saved} onClick={() => toggleWatchlist(title)}>
              {saved ? <BookmarkCheck className="text-accent" /> : <BookmarkPlus />} {saved ? 'In watchlist' : 'Add to watchlist'}
            </Button>
            {tmdbUrl && (
              <Button asChild variant="ghost">
                <a href={tmdbUrl} target="_blank" rel="noopener noreferrer">
                  <Info /> Details
                  <span className="sr-only">on TMDB (opens in a new tab)</span>
                </a>
              </Button>
            )}
            <Button variant="secondary" onClick={onSpinAgain} disabled={spinning}>
              <RotateCcw /> Pick another
            </Button>
          </div>
          {primary && !directUrl && (
            <p className="text-xs text-subtle">
              “Watch on {primary.name}” {primary.searchUrl ? 'searches for this title there' : 'opens the service: search for the title there'}, or use “All watch options” for direct links.
            </p>
          )}
        </div>
      </Card>
    </motion.div>
  );
}
