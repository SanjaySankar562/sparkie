import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { Dices, RefreshCw, RotateCcw } from 'lucide-react';
import type { WatchTitle } from '@/services/streaming/types';
import { countActiveWatchFilters } from '@/services/streaming/discover';
import { setWatchPool } from '@/services/chat/candidates';
import { regionConfig } from '@/services/streaming/regions';
import { recentIds, useStore } from '@/services/storage/store';
import { useHealth } from '@/hooks/useHealth';
import { useMediaQuery } from '@/hooks/useAppChrome';
import { languageName } from '@/utils/format';
import { MOMENT_BOOST, watchLean } from '@/utils/moment';
import { Wheel } from '@/components/wheel-picker/Wheel';
import { useWheelPicker } from '@/components/wheel-picker/useWheelPicker';
import { PickButton } from '@/components/wheel-picker/PickButton';
import { PickerLayout } from '@/components/filters/PickerLayout';
import { ErrorBoundary } from '@/components/shared/Errors';
import { Button } from '@/components/ui/button';
import { EmptyState, Notice, Spinner } from '@/components/ui/primitives';
import { WatchFiltersPanel, watchFilterSummary } from './WatchFiltersPanel';
import { TmdbCredit } from './TmdbCredit';
import { WatchResult } from './WatchResult';
import { useWatchPool } from './useWatchPool';

export default function WatchPage() {
  const health = useHealth();
  const live = health?.movies === true;
  const prefs = useStore((s) => s.watchFilters);
  const regionCode = useStore((s) => s.settings.region);
  const excludedGenres = useStore((s) => s.exclusions.genres);
  const history = useStore((s) => s.history);
  const allowRepeats = useStore((s) => s.settings.allowRepeats);
  const timeAware = useStore((s) => s.settings.timeAware);
  const addHistory = useStore((s) => s.addHistory);
  const resetFilters = useStore((s) => s.resetFilters);
  const saveDefaults = useStore((s) => s.saveDefaults);
  const setWatchFilters = useStore((s) => s.setWatchFilters);
  const sideBySide = useMediaQuery('(min-width: 1536px)');
  const resultRef = useRef<HTMLDivElement>(null);
  // Search and the chat open a title here by passing it in the navigation state.
  const opened = (useLocation().state as { title?: WatchTitle } | null)?.title ?? null;
  const [selected, setSelected] = useState<WatchTitle | null>(opened);
  const region = regionConfig(regionCode);

  const { state, noProviders, nextPage } = useWatchPool(live, prefs, region.code, excludedGenres);
  const titles = useMemo(() => (state.status === 'ready' ? state.titles : []), [state]);
  const byId = useMemo(() => new Map(titles.map((t) => [t.id, t])), [titles]);
  const items = useMemo(() => titles.map((t) => ({ id: t.id, label: t.title, emoji: t.media === 'tv' ? '📺' : '🎬' })), [titles]);
  const recent = useMemo(() => recentIds(history, 'watch'), [history]);

  // The chat picks only from the titles on this wheel.
  useEffect(() => {
    setWatchPool(titles);
    return () => {
      setWatchPool([]);
    };
  }, [titles]);

  // A title opened while already on this page (from the chat): show it.
  useEffect(() => {
    if (!opened) return;
    setSelected(opened);
    if (!sideBySide) requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [opened]);

  // Only when both films and series are on the wheel; a type filter already decided otherwise.
  const moment = timeAware && prefs.type === 'any' ? watchLean() : null;
  const lean = moment?.label;
  const picker = useWheelPicker(items, {
    recentIds: recent,
    allowRepeats,
    weight: moment ? (w) => (byId.get(w.id)?.media === moment.media ? MOMENT_BOOST : 1) : undefined,
    onPicked: (w) => {
      const t = byId.get(w.id);
      if (!t) return;
      addHistory({ kind: 'watch', refId: w.id, title: w.label, emoji: w.emoji });
      setSelected(t);
      if (!sideBySide) requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    },
  });
  const spinning = picker.phase === 'spinning';
  const loading = health === null || state.status === 'loading';

  return (
    <PickerLayout
      title="Watch"
      subtitle="Pick your services and mood — spin for a movie or series that’s actually streaming where you are."
      filters={<WatchFiltersPanel live={live} />}
      filterCount={countActiveWatchFilters(prefs) + (prefs.platforms.length ? 1 : 0)}
      filterSummary={watchFilterSummary(prefs, region.code)}
      onReset={() => resetFilters('watch')}
      onSaveDefaults={() => saveDefaults('watch')}
      above={
        health && !live ? (
          <Notice className="mb-6" title="Built-in list mode">
            {health.server ? 'The movie database (TMDB) isn’t set up on this server' : 'The movie database can’t be reached'}, so picks come from Sparkie’s built-in list of about 50 well-known titles. Streaming availability, ratings and service filters aren’t available in this mode.
          </Notice>
        ) : null
      }
      wheel={
        <>
          <Wheel
            label="Watch wheel"
            segments={picker.segments}
            position={picker.position}
            spinning={spinning}
            winnerId={picker.winner?.id}
            onSpin={(direction) => void picker.spin(direction)}
            announcement={picker.announcement}
            disabled={loading}
          />
          <PickButton onClick={() => void picker.spin()} spinning={spinning} disabled={loading || items.length === 0}>
            {loading ? <Spinner label="Loading titles" /> : <Dices />} {loading ? 'Finding titles…' : 'Pick Something to Watch'}
          </PickButton>
          {lean && <p className="text-center text-xs text-subtle">{lean}</p>}
          {state.status === 'ready' && (
            <p className="text-center text-sm text-muted" aria-live="polite">
              {items.length} title{items.length === 1 ? '' : 's'} {live ? `streaming in ${region.name}` : 'in the built-in list'} match your filters.
              {/* Only when TMDB has another page; otherwise "different titles" would be the same ones. */}
              {live && state.pages > 1 && (
                <>
                  {' '}
                  <button type="button" onClick={nextPage} className="inline-flex items-center gap-1 font-medium text-accent hover:underline">
                    <RefreshCw className="size-3" /> Different titles
                  </button>
                </>
              )}
            </p>
          )}
          {state.status === 'ready' && state.skipped.map((s) => <p key={s.media} className="text-center text-xs text-subtle">{s.reason}</p>)}
          {/* Few or no matches: streaming data, especially for Indian regional languages, has gaps. */}
          {live && state.status === 'ready' && !noProviders && items.length < 5 && (
            <Notice
              tone="warning"
              title={items.length ? `Only ${items.length} title${items.length === 1 ? '' : 's'} found` : undefined}
              action={
                prefs.platforms.length > 0 && (
                  <Button variant="outline" size="sm" onClick={() => setWatchFilters({ platforms: [] })}>
                    Try all services
                  </Button>
                )
              }
            >
              TMDB, our movie data source, only lists {items.length === 0 ? 'no' : items.length} {prefs.language ? `${languageName(prefs.language)} ` : ''}title{items.length === 1 ? '' : 's'} for these filters
              {prefs.platforms.length ? ' on the services you picked' : ''} in {region.name}. Its streaming data (from JustWatch) can be incomplete, especially for Indian regional languages, so
              some titles that are streaming won’t show up.
            </Notice>
          )}
          {state.status === 'error' && (
            <Notice tone="warning" title="Couldn’t load titles">
              {state.message}
            </Notice>
          )}
          {state.status === 'ready' && items.length === 0 && (
            <EmptyState
              emoji="🍿"
              title={noProviders ? `No availability data for these services in ${region.name}` : 'Nothing matches'}
              action={
                <Button variant="outline" onClick={() => resetFilters('watch')}>
                  <RotateCcw /> Reset filters
                </Button>
              }
            >
              {noProviders ? 'Try selecting other streaming services.' : 'Try fewer genres, a wider year range or another language.'}
            </EmptyState>
          )}
        </>
      }
      result={
        <div ref={resultRef} className="scroll-mt-20 space-y-4">
          <ErrorBoundary label="the result">
            {selected ? (
              <WatchResult key={selected.id} title={selected} spinning={spinning} onSpinAgain={() => void picker.spin()} />
            ) : (
              <EmptyState emoji="🍿" title="Your pick will appear here">
                Spin to get a title with its rating and where it’s streaming in {region.name}.
              </EmptyState>
            )}
          </ErrorBoundary>
          {live && <TmdbCredit />}
        </div>
      }
    />
  );
}
