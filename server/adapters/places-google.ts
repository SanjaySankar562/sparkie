// Restaurant search with Google Places API (New) — Text Search. Ratings and opening hours
// come straight from Google; nothing is estimated. Requires GOOGLE_PLACES_API_KEY.
import { PublicError } from '../errors.ts';

export interface Restaurant {
  id: string;
  name: string;
  address: string;
  rating?: number;
  ratingCount?: number;
  /** Google's price level, 1 (inexpensive) – 4 (very expensive). */
  priceLevel?: number;
  openNow?: boolean;
  mapsUrl: string;
}

export interface PlacesAdapter {
  search(query: string, near?: { lat: number; lng: number }): Promise<Restaurant[]>;
}

const FIELDS = ['places.id', 'places.displayName', 'places.formattedAddress', 'places.rating', 'places.userRatingCount', 'places.priceLevel', 'places.googleMapsUri', 'places.currentOpeningHours.openNow'].join(',');

const PRICE_LEVELS: Record<string, number> = {
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 4,
};

interface RawPlace {
  id: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  googleMapsUri?: string;
  currentOpeningHours?: { openNow?: boolean };
}

export function createGooglePlaces(apiKey: string, fetchImpl: typeof fetch = fetch): PlacesAdapter {
  return {
    async search(query, near) {
      const body: Record<string, unknown> = { textQuery: query, pageSize: 8, includedType: 'restaurant' };
      // Coarse bias only (≈1 km precision); coordinates are not stored or logged.
      if (near) body.locationBias = { circle: { center: { latitude: round(near.lat), longitude: round(near.lng) }, radius: 5000 } };
      let res: Response;
      try {
        res = await fetchImpl('https://places.googleapis.com/v1/places:searchText', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'X-Goog-Api-Key': apiKey, 'X-Goog-FieldMask': FIELDS },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(10_000),
        });
      } catch {
        throw new PublicError(504, 'places_unavailable', 'Google Maps didn’t respond. Try again.');
      }
      if (res.status === 403 || res.status === 401) throw new PublicError(503, 'places_auth', 'The Google Maps key on this server isn’t allowed to search places.');
      if (res.status === 429) throw new PublicError(429, 'places_busy', 'Restaurant search is busy. Try again in a moment.');
      if (!res.ok) throw new PublicError(502, 'places_unavailable', 'Restaurant search is unavailable right now.');
      const data = (await res.json()) as { places?: RawPlace[] };
      return (data.places ?? []).map((p) => ({
        id: p.id,
        name: p.displayName?.text ?? 'Unnamed place',
        address: p.formattedAddress ?? '',
        rating: p.rating,
        ratingCount: p.userRatingCount,
        priceLevel: p.priceLevel ? PRICE_LEVELS[p.priceLevel] : undefined,
        openNow: p.currentOpeningHours?.openNow,
        mapsUrl: p.googleMapsUri ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.displayName?.text ?? query)}&query_place_id=${encodeURIComponent(p.id)}`,
      }));
    },
  };
}

const round = (n: number) => Math.round(n * 100) / 100;
