// Shared by the app and the API server: keep this file free of imports.

export interface WatchGenre {
  id: string;
  label: string;
  /** TMDB movie genre ids (OR). */
  movie: number[];
  /** TMDB TV genre ids (OR). Empty = TMDB has no series equivalent. */
  tv: number[];
}

export const WATCH_GENRES = [
  { id: 'action', label: 'Action', movie: [28, 12], tv: [10759] },
  { id: 'comedy', label: 'Comedy', movie: [35], tv: [35] },
  { id: 'drama', label: 'Drama', movie: [18], tv: [18] },
  // TMDB has no "Thriller" genre for series; Crime and Mystery are the closest.
  { id: 'thriller', label: 'Thriller', movie: [53], tv: [80, 9648] },
  { id: 'mystery', label: 'Mystery', movie: [9648], tv: [9648] },
  { id: 'horror', label: 'Horror', movie: [27], tv: [] },
  { id: 'romance', label: 'Romance', movie: [10749], tv: [] },
  { id: 'scifi', label: 'Sci-fi', movie: [878], tv: [10765] },
  { id: 'fantasy', label: 'Fantasy', movie: [14], tv: [10765] },
  { id: 'animation', label: 'Animation', movie: [16], tv: [16] },
  { id: 'documentary', label: 'Documentary', movie: [99], tv: [99] },
  { id: 'family', label: 'Family', movie: [10751], tv: [10751, 10762] },
] as const satisfies readonly WatchGenre[];

export type WatchGenreId = (typeof WATCH_GENRES)[number]['id'];

export const MOODS = [
  { id: 'relaxing', label: 'Relaxing', emoji: '😌', genres: ['comedy', 'family', 'animation', 'romance'] },
  { id: 'exciting', label: 'Exciting', emoji: '⚡', genres: ['action', 'scifi', 'fantasy'] },
  { id: 'emotional', label: 'Emotional', emoji: '🥹', genres: ['drama', 'romance'] },
  { id: 'funny', label: 'Funny', emoji: '😂', genres: ['comedy'] },
  { id: 'suspenseful', label: 'Suspenseful', emoji: '😰', genres: ['thriller', 'mystery', 'horror'] },
  { id: 'inspiring', label: 'Inspiring', emoji: '✨', genres: ['documentary', 'drama'] },
] as const satisfies readonly { id: string; label: string; emoji: string; genres: readonly WatchGenreId[] }[];

export type MoodId = (typeof MOODS)[number]['id'];

const GENRE_BY_ID = new Map<string, WatchGenre>(WATCH_GENRES.map((g) => [g.id, g]));

/** The genres to search: those picked, plus the ones the mood suggests. */
export function effectiveGenres(genres: readonly string[], mood: string | null): string[] {
  const moodGenres: readonly string[] = MOODS.find((m) => m.id === mood)?.genres ?? [];
  return [...new Set([...genres, ...moodGenres])].filter((g) => GENRE_BY_ID.has(g));
}

/** Map our genre ids to TMDB ids for one media type. */
export function tmdbGenreIds(genres: readonly string[], media: 'movie' | 'tv'): number[] {
  return [...new Set(genres.flatMap((g) => GENRE_BY_ID.get(g)?.[media] ?? []))];
}

/** Reverse lookup used to label TMDB results with our genres. */
export function genresFromTmdb(ids: readonly number[], media: 'movie' | 'tv'): string[] {
  return WATCH_GENRES.filter((g) => (g[media] as readonly number[]).some((id) => ids.includes(id))).map((g) => g.id);
}
