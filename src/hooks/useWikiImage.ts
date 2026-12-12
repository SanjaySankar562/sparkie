import { useEffect, useState } from 'react';

export interface WikiImage {
  src: string;
  /** Wikipedia file page with the photo's author and licence. */
  filePage: string;
}

const cache = new Map<string, Promise<WikiImage | null>>();

/** Look up the lead (freely licensed) photo of a Wikipedia article. */
export function lookupWikiImage(title: string): Promise<WikiImage | null> {
  let p = cache.get(title);
  if (!p) {
    const url =
      'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&prop=pageimages' +
      `&piprop=thumbnail%7Cname&pithumbsize=640&redirects=1&origin=*&titles=${encodeURIComponent(title)}`;
    p = fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { query?: { pages?: { thumbnail?: { source: string }; pageimage?: string }[] } } | null) => {
        const page = data?.query?.pages?.[0];
        if (!page?.thumbnail?.source || !page.pageimage) return null;
        return { src: page.thumbnail.source, filePage: `https://en.wikipedia.org/wiki/File:${encodeURIComponent(page.pageimage)}` };
      })
      .catch(() => {
        cache.delete(title); // allow a retry later (e.g. when back online)
        return null;
      });
    cache.set(title, p);
  }
  return p;
}

export function useWikiImage(title: string | undefined): { image: WikiImage | null; loading: boolean } {
  const [state, setState] = useState<{ title?: string; image: WikiImage | null; loading: boolean }>({ image: null, loading: !!title });
  useEffect(() => {
    if (!title) {
      setState({ image: null, loading: false });
      return;
    }
    let alive = true;
    setState({ title, image: null, loading: true });
    lookupWikiImage(title).then((image) => alive && setState({ title, image, loading: false }));
    return () => {
      alive = false;
    };
  }, [title]);
  return { image: state.image, loading: state.loading };
}
