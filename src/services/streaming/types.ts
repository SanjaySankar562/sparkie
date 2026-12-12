// Watch result shapes shared by the app and the API server: keep this file free of imports.

export interface Rating {
  value: number;
  count: number;
  source: 'TMDB';
}

export interface WatchTitle {
  /** "tmdb:movie:123" for live results, "c-..." for curated ones. */
  id: string;
  source: 'tmdb' | 'curated';
  tmdbId?: number;
  media: 'movie' | 'tv';
  title: string;
  year?: number;
  overview: string;
  /** Full poster URL, when available. */
  poster?: string | null;
  genres: string[];
  language?: string;
  rating?: Rating;
}

export interface ProviderOffer {
  id: number;
  name: string;
  logo: string | null;
}

export interface WatchAvailability {
  region: string;
  /** TMDB's watch page for this title (it lists JustWatch deep links). */
  link: string | null;
  flatrate: ProviderOffer[];
  free: ProviderOffer[];
  ads: ProviderOffer[];
  rent: ProviderOffer[];
  buy: ProviderOffer[];
}

/** A direct link to the title on one streaming service. */
export interface WatchLink {
  /** The service's name as the links source writes it, e.g. "Netflix". */
  service: string;
  url: string;
}

export interface WatchDetails extends WatchTitle {
  backdrop?: string | null;
  originCountry: string[];
  runtime?: number;
  seasons?: number;
  episodes?: number;
  episodeRuntime?: number;
  certification?: string;
  imdbId?: string;
  availability: WatchAvailability;
  /** Direct links for subscription and free services; missing when the links service isn't set up. */
  links?: WatchLink[];
}

export interface DiscoverResponse {
  results: WatchTitle[];
  /** Media types skipped because TMDB can't express the filters for them, with a reason. */
  skipped: { media: 'movie' | 'tv'; reason: string }[];
  /** Pages TMDB has for this query (the larger of movies and series), so the app knows if "Different titles" can show more. */
  pages: number;
}
