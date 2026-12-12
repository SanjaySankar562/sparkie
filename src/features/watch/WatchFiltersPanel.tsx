import { CONTENT_TYPES, usesGenreFilters, type AgeLimit, type ContentType, type Runtime, type WatchFilters } from '@/services/streaming/discover';
import { MOODS, WATCH_GENRES } from '@/services/streaming/genres';
import { REGIONS, regionConfig } from '@/services/streaming/regions';
import { useStore, type WatchPrefs } from '@/services/storage/store';
import { ChipGroup, FieldLabel, FilterSection, Segmented, type Option } from '@/components/ui/choice';
import { Input, SwitchRow } from '@/components/ui/primitives';
import { labelFor } from '@/features/shared/labels';
import { languageName } from '@/utils/format';
import { cn } from '@/utils/cn';

const TYPE_LABEL: Record<ContentType, string> = { any: 'Any', movie: 'Movies', tv: 'Series', anime: 'Anime', documentary: 'Documentaries' };
const TYPE_OPTIONS: Option<ContentType>[] = CONTENT_TYPES.map((t) => ({ value: t, label: TYPE_LABEL[t] }));
export const GENRE_OPTIONS: Option<string>[] = WATCH_GENRES.map((g) => ({ value: g.id, label: g.label }));
const MOOD_OPTIONS: Option<string>[] = [{ value: 'any', label: 'Any mood' }, ...MOODS.map((m) => ({ value: m.id, label: m.label, emoji: m.emoji }))];
const LANGUAGES = ['en', 'hi', 'ta', 'te', 'ml', 'kn', 'bn', 'mr', 'ko', 'ja', 'es', 'fr'];
const COUNTRIES: Option<string>[] = [
  { value: 'IN', label: 'India' },
  { value: 'US', label: 'United States' },
  { value: 'GB', label: 'United Kingdom' },
  { value: 'KR', label: 'South Korea' },
  { value: 'JP', label: 'Japan' },
  { value: 'ES', label: 'Spain' },
  { value: 'FR', label: 'France' },
  { value: 'DE', label: 'Germany' },
];
const RUNTIME_OPTIONS: Option<Runtime>[] = [
  { value: 'any', label: 'Any' },
  { value: 'short', label: 'Short' },
  { value: 'medium', label: 'Medium' },
  { value: 'long', label: 'Long' },
];
const AGE_OPTIONS: Option<AgeLimit>[] = [
  { value: 'any', label: 'Any' },
  { value: 'kids', label: 'Kids' },
  { value: 'teens', label: 'Up to teens' },
];

export function watchFilterSummary(f: WatchPrefs, region: string): string[] {
  const r = regionConfig(region);
  const out: string[] = [];
  if (f.platforms.length) out.push(...r.platforms.filter((p) => f.platforms.includes(p.id)).map((p) => p.name));
  if (f.type !== 'any') out.push(TYPE_LABEL[f.type]);
  out.push(...f.genres.map((g) => labelFor(GENRE_OPTIONS, g)));
  if (f.mood) out.push(labelFor(MOOD_OPTIONS, f.mood));
  if (f.language) out.push(languageName(f.language) ?? f.language);
  if (f.originCountry) out.push(`From ${labelFor(COUNTRIES, f.originCountry)}`);
  if (f.yearFrom !== null || f.yearTo !== null) out.push(`${f.yearFrom ?? '…'}–${f.yearTo ?? 'now'}`);
  if (f.minRating !== null) out.push(`${f.minRating}+ rating`);
  if (f.runtime !== 'any') out.push(`${labelFor(RUNTIME_OPTIONS, f.runtime)} runtime`);
  if (f.age !== 'any') out.push(labelFor(AGE_OPTIONS, f.age));
  return out;
}

function SelectField({ id, label, value, options, onChange, placeholder }: { id: string; label: string; value: string | null; options: Option<string>[]; onChange: (v: string | null) => void; placeholder: string }) {
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      <select
        id={id}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || null)}
        className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

const toYear = (v: string): number | null => {
  const n = Number(v);
  return v.trim() && Number.isInteger(n) && n >= 1900 && n <= 2100 ? n : null;
};

/** `live`: TMDB is configured, so platform, age and rating filters work. */
export function WatchFiltersPanel({ live }: { live: boolean }) {
  const f = useStore((s) => s.watchFilters);
  const set = useStore((s) => s.setWatchFilters);
  const regionCode = useStore((s) => s.settings.region);
  const allowRepeats = useStore((s) => s.settings.allowRepeats);
  const setSettings = useStore((s) => s.setSettings);
  const region = regionConfig(regionCode);
  const genresApply = usesGenreFilters(f.type);
  const set2 = (patch: Partial<WatchFilters>) => set(patch);

  return (
    <div>
      <FilterSection title="Where you watch" summary={`${region.name} · ${f.platforms.length ? `${f.platforms.length} services` : 'all services'}`} defaultOpen>
        <Segmented
          label="Country"
          options={REGIONS.map((r) => ({ value: r.code, label: r.name }))}
          value={region.code}
          onChange={(code) => setSettings({ region: code })}
        />
        <fieldset disabled={!live} className={cn(!live && 'opacity-50')}>
          <legend className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">Streaming services</legend>
          <ChipGroup label="Streaming services" options={region.platforms.map((p) => ({ value: p.id, label: p.name }))} value={f.platforms} onChange={(platforms) => set({ platforms })} />
        </fieldset>
        <p className="text-xs text-muted">{live ? 'None selected = any of them. Availability comes from JustWatch via TMDB.' : 'Needs the movie database (TMDB) to be set up on the server.'}</p>
      </FilterSection>

      <FilterSection title="What to watch" summary={TYPE_LABEL[f.type]} defaultOpen>
        <Segmented label="Content type" options={TYPE_OPTIONS} value={f.type} onChange={(type) => set2({ type })} />
        <fieldset disabled={!genresApply} className={cn('space-y-3', !genresApply && 'opacity-50')}>
          <legend className="sr-only">Genres and mood</legend>
          <FieldLabel>Genres</FieldLabel>
          <ChipGroup label="Genres" options={GENRE_OPTIONS} value={f.genres} onChange={(genres) => set2({ genres })} />
          <FieldLabel>Mood</FieldLabel>
          <ChipGroup
            label="Mood"
            options={MOOD_OPTIONS.slice(1)}
            value={f.mood ? [f.mood] : []}
            onChange={(v) => set2({ mood: v.find((m) => m !== f.mood) ?? null })}
          />
        </fieldset>
        {!genresApply && <p className="text-xs text-muted">Genre and mood don’t apply to {TYPE_LABEL[f.type].toLowerCase()}.</p>}
      </FilterSection>

      <FilterSection title="Language & origin" summary={[f.language && languageName(f.language), f.originCountry].filter(Boolean).join(' · ') || 'Any'}>
        <SelectField id="watch-lang" label="Original language" value={f.language} placeholder="Any language" options={LANGUAGES.map((l) => ({ value: l, label: languageName(l) ?? l }))} onChange={(language) => set2({ language })} />
        <SelectField id="watch-country" label="Country of origin" value={f.originCountry} placeholder="Any country" options={COUNTRIES} onChange={(originCountry) => set2({ originCountry })} />
      </FilterSection>

      <FilterSection title="Year, rating & length" summary={[f.yearFrom || f.yearTo ? `${f.yearFrom ?? '…'}–${f.yearTo ?? 'now'}` : '', f.minRating ? `${f.minRating}+` : ''].filter(Boolean).join(' · ') || 'Any'}>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm">
            <span className="mb-1 block text-xs font-medium text-muted">Released from</span>
            <Input inputMode="numeric" placeholder="e.g. 2015" defaultValue={f.yearFrom ?? ''} key={`from-${f.yearFrom}`} onBlur={(e) => set2({ yearFrom: toYear(e.target.value) })} />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-xs font-medium text-muted">to</span>
            <Input inputMode="numeric" placeholder="now" defaultValue={f.yearTo ?? ''} key={`to-${f.yearTo}`} onBlur={(e) => set2({ yearTo: toYear(e.target.value) })} />
          </label>
        </div>
        <fieldset disabled={!live} className={cn('space-y-2', !live && 'opacity-50')}>
          <legend className="mb-1 text-xs font-semibold tracking-wide text-muted uppercase">Minimum TMDB rating</legend>
          <Segmented
            label="Minimum rating"
            options={[
              { value: 'any', label: 'Any' },
              { value: '6', label: '6+' },
              { value: '7', label: '7+' },
              { value: '8', label: '8+' },
            ]}
            value={f.minRating === null ? 'any' : String(f.minRating)}
            onChange={(v) => set2({ minRating: v === 'any' ? null : Number(v) })}
          />
        </fieldset>
        <FieldLabel>Runtime</FieldLabel>
        <Segmented label="Runtime" options={RUNTIME_OPTIONS} value={f.runtime} onChange={(runtime) => set2({ runtime })} />
        <p className="text-xs text-muted">Movies: short &lt; 100 min, long &gt; 140 min. Series: per episode, short &lt; 30 min, long &gt; 60 min.</p>
        <fieldset disabled={!live} className={cn('space-y-2', !live && 'opacity-50')}>
          <legend className="mb-1 text-xs font-semibold tracking-wide text-muted uppercase">Age rating</legend>
          <Segmented label="Age rating" options={AGE_OPTIONS} value={f.age} onChange={(age) => set2({ age })} />
          <p className="text-xs text-muted">Uses {region.name}’s film certificates ({region.certifications.teens.split('|').join(', ')}). Applies to movies only.</p>
        </fieldset>
      </FilterSection>

      <FilterSection title="Wheel">
        <SwitchRow id="watch-repeats" label="Allow repeats" hint="Off: avoids your last 5 picks" checked={allowRepeats} onCheckedChange={(v) => setSettings({ allowRepeats: v })} />
      </FilterSection>
    </div>
  );
}
