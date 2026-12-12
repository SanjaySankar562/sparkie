// Streaming platforms offered per country. Add a country by adding an entry here.
// Availability itself is never assumed from this list — it comes from TMDB (JustWatch data).

export interface StreamingPlatform {
  id: string;
  name: string;
  /** Names TMDB may use for this service (case and punctuation are ignored). */
  aliases: string[];
  homeUrl: string;
  /** The service's search page: {q} is the title, {cc} the lowercase country code. Only for formats checked to work. */
  searchUrl?: string;
}

export interface RegionConfig {
  code: string;
  name: string;
  /** Path segment JustWatch uses for this country. */
  justwatch: string;
  platforms: StreamingPlatform[];
  /** TMDB movie certifications for the age filter (pipe = OR). */
  certifications: { kids: string; teens: string };
}

const NETFLIX: StreamingPlatform = { id: 'netflix', name: 'Netflix', aliases: ['Netflix'], homeUrl: 'https://www.netflix.com/', searchUrl: 'https://www.netflix.com/search?q={q}' };
const PRIME: StreamingPlatform = { id: 'prime-video', name: 'Prime Video', aliases: ['Amazon Prime Video', 'Prime Video'], homeUrl: 'https://www.primevideo.com/', searchUrl: 'https://www.primevideo.com/search?phrase={q}' };
const APPLE: StreamingPlatform = { id: 'apple-tv', name: 'Apple TV+', aliases: ['Apple TV+', 'Apple TV Plus', 'Apple TV'], homeUrl: 'https://tv.apple.com/', searchUrl: 'https://tv.apple.com/{cc}/search?term={q}' };
const DISNEY: StreamingPlatform = { id: 'disney-plus', name: 'Disney+', aliases: ['Disney Plus', 'Disney+'], homeUrl: 'https://www.disneyplus.com/' };

export const REGIONS: RegionConfig[] = [
  {
    code: 'IN',
    name: 'India',
    justwatch: 'in',
    platforms: [
      NETFLIX,
      PRIME,
      { id: 'jiohotstar', name: 'JioHotstar', aliases: ['JioHotstar', 'Jio Hotstar', 'Hotstar', 'Disney+ Hotstar', 'Disney Plus Hotstar', 'JioCinema'], homeUrl: 'https://www.hotstar.com/in' },
      { id: 'sonyliv', name: 'SonyLIV', aliases: ['SonyLIV', 'Sony Liv'], homeUrl: 'https://www.sonyliv.com/' },
      { id: 'zee5', name: 'ZEE5', aliases: ['Zee5'], homeUrl: 'https://www.zee5.com/', searchUrl: 'https://www.zee5.com/search?q={q}' },
      APPLE,
      { id: 'aha', name: 'aha', aliases: ['aha'], homeUrl: 'https://www.aha.video/' },
      { id: 'sun-nxt', name: 'Sun NXT', aliases: ['Sun Nxt', 'SunNXT'], homeUrl: 'https://www.sunnxt.com/', searchUrl: 'https://www.sunnxt.com/search?q={q}' },
    ],
    certifications: { kids: 'U', teens: 'U|UA|UA 7+|UA 13+' },
  },
  {
    code: 'US',
    name: 'United States',
    justwatch: 'us',
    platforms: [
      NETFLIX,
      PRIME,
      DISNEY,
      { id: 'hulu', name: 'Hulu', aliases: ['Hulu'], homeUrl: 'https://www.hulu.com/' },
      { id: 'hbo-max', name: 'HBO Max', aliases: ['HBO Max', 'Max'], homeUrl: 'https://www.hbomax.com/' },
      APPLE,
      { id: 'peacock', name: 'Peacock', aliases: ['Peacock', 'Peacock Premium', 'Peacock Premium Plus'], homeUrl: 'https://www.peacocktv.com/' },
      { id: 'paramount-plus', name: 'Paramount+', aliases: ['Paramount Plus', 'Paramount+', 'Paramount Plus Essential', 'Paramount Plus Premium'], homeUrl: 'https://www.paramountplus.com/' },
    ],
    certifications: { kids: 'G|PG', teens: 'G|PG|PG-13' },
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    justwatch: 'uk',
    platforms: [
      NETFLIX,
      PRIME,
      DISNEY,
      APPLE,
      { id: 'bbc-iplayer', name: 'BBC iPlayer', aliases: ['BBC iPlayer'], homeUrl: 'https://www.bbc.co.uk/iplayer', searchUrl: 'https://www.bbc.co.uk/iplayer/search?q={q}' },
      { id: 'itvx', name: 'ITVX', aliases: ['ITVX'], homeUrl: 'https://www.itv.com/' },
      { id: 'channel-4', name: 'Channel 4', aliases: ['Channel 4', 'Channel4', 'All 4'], homeUrl: 'https://www.channel4.com/' },
      { id: 'now', name: 'NOW', aliases: ['NOW', 'Now TV'], homeUrl: 'https://www.nowtv.com/' },
    ],
    certifications: { kids: 'U|PG', teens: 'U|PG|12A|12' },
  },
];

export function regionConfig(code: string): RegionConfig {
  return REGIONS.find((r) => r.code === code) ?? REGIONS[0]!;
}

export function normalizeProviderName(name: string): string {
  return name.toLowerCase().replace(/\+/g, 'plus').replace(/[^a-z0-9]/g, '');
}

const AD_TIER_SUFFIXES = ['withads', 'standardwithads', 'basicwithads'];

/** Whether a TMDB provider name is this platform (including its ad-supported tiers). */
export function providerMatches(platform: StreamingPlatform, providerName: string): boolean {
  const n = normalizeProviderName(providerName);
  return platform.aliases.some((alias) => {
    const a = normalizeProviderName(alias);
    return n === a || AD_TIER_SUFFIXES.some((s) => n === a + s);
  });
}

/** Find which of our platforms a TMDB provider belongs to, if any. */
export function platformForProvider(region: RegionConfig, providerName: string): StreamingPlatform | undefined {
  return region.platforms.find((p) => providerMatches(p, providerName));
}

/** Where "Watch on" goes without a direct link: a search for the title on the service, or its home page. */
export function serviceSearchUrl(region: RegionConfig, platform: StreamingPlatform, title: string): string {
  if (!platform.searchUrl) return platform.homeUrl;
  return platform.searchUrl.replace('{q}', encodeURIComponent(title)).replace('{cc}', region.code.toLowerCase());
}

export function justWatchSearchUrl(region: RegionConfig, title: string): string {
  return `https://www.justwatch.com/${region.justwatch}/search?q=${encodeURIComponent(title)}`;
}
