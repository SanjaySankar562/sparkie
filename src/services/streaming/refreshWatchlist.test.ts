import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WatchTitle } from './types';

vi.mock('@/services/api/client', async (actual) => ({ ...(await actual<typeof import('@/services/api/client')>()), api: vi.fn() }));
const { api, ApiError } = await import('@/services/api/client');
const { useStore } = await import('@/services/storage/store');
const { refreshWatchlist, REFRESH_AFTER, KEEP_LIMIT } = await import('./refreshWatchlist');

const NOW = 1_000_000_000_000;
const movie = (n: number, overview: string): WatchTitle => ({
  id: `tmdb:movie:${n}`,
  source: 'tmdb',
  tmdbId: n,
  media: 'movie',
  title: `Film ${n}`,
  year: 2020,
  overview,
  poster: `https://image.tmdb.org/${n}.jpg`,
  genres: ['Drama'],
});
const saved = (title: WatchTitle, addedAt: number) => ({ title, addedAt, watched: true });
const list = () => useStore.getState().watchlist;

beforeEach(() => {
  useStore.getState().resetAll();
  vi.mocked(api).mockReset();
});

describe('refreshWatchlist', () => {
  it('re-fetches titles nearing 6 months, leaves newer ones and curated ones alone', async () => {
    const curated: WatchTitle = { ...movie(9, 'ours'), id: 'c-9', source: 'curated', tmdbId: undefined };
    useStore.setState({
      watchlist: [saved(movie(1, 'old'), NOW - REFRESH_AFTER - 1), saved(movie(2, 'new'), NOW - 1000), saved(curated, 0)],
    });
    vi.mocked(api).mockResolvedValue({ ...movie(1, 'fresh'), availability: {}, originCountry: [] });

    await refreshWatchlist(NOW);

    expect(api).toHaveBeenCalledTimes(1);
    expect(vi.mocked(api).mock.calls[0][0]).toBe('/api/watch/title/movie/1?region=IN&links=0');
    expect(list()[0]).toEqual({ title: movie(1, 'fresh'), addedAt: NOW - REFRESH_AFTER - 1, fetchedAt: NOW, watched: true });
    expect(list()[1].title.overview).toBe('new');
  });

  it('past 6 months, drops TMDB data it cannot refresh but keeps the name', async () => {
    useStore.setState({ watchlist: [saved(movie(1, 'old'), NOW - KEEP_LIMIT - 1)] });
    vi.mocked(api).mockRejectedValue(new ApiError('Not configured', 503, 'not_configured'));

    await refreshWatchlist(NOW);

    expect(list()[0].title).toEqual({ id: 'tmdb:movie:1', source: 'tmdb', tmdbId: 1, media: 'movie', title: 'Film 1', year: 2020, overview: '', genres: [] });
    expect(list()[0].watched).toBe(true);
  });

  it('without a TMDB key, strips every old title over two starts instead of the same 20 each time', async () => {
    const old = Array.from({ length: 21 }, (_, i) => saved(movie(i + 1, 'old'), NOW - KEEP_LIMIT - 1 - i));
    useStore.setState({ watchlist: old });
    vi.mocked(api).mockRejectedValue(new ApiError('Not configured', 503, 'not_configured'));

    await refreshWatchlist(NOW);
    expect(list().filter((w) => w.title.overview === 'old')).toHaveLength(1);

    vi.mocked(api).mockClear();
    await refreshWatchlist(NOW + 1000);
    expect(api).toHaveBeenCalledTimes(1);
    expect(list().every((w) => w.title.overview === '')).toBe(true);
  });

  it('keeps the data through a passing TMDB outage', async () => {
    useStore.setState({ watchlist: [saved(movie(1, 'old'), NOW - KEEP_LIMIT - 1)] });
    vi.mocked(api).mockRejectedValue(new ApiError('Unavailable', 502, 'movies_unavailable'));

    await refreshWatchlist(NOW);

    expect(list()[0].title.overview).toBe('old');
  });

  it('keeps everything when offline, to try again later', async () => {
    useStore.setState({ watchlist: [saved(movie(1, 'old'), NOW - KEEP_LIMIT - 1)] });
    vi.mocked(api).mockRejectedValue(new ApiError('Offline', 0, 'offline'));

    await refreshWatchlist(NOW);

    expect(list()[0].title.overview).toBe('old');
  });
});
