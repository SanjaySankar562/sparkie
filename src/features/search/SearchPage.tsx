import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { SEARCH_LIMIT, searchDishes } from '@/services/search/search';
import { Input } from '@/components/ui/primitives';

export default function SearchPage() {
  // The query lives in the address, so Back from a recipe returns to the same results.
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const hits = useMemo(() => searchDishes(query), [query]);

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-5">
      <h1 className="font-display text-2xl font-bold tracking-tight">Search</h1>
      <Input
        type="search"
        autoFocus
        aria-label="Search dishes"
        placeholder="A dish, an ingredient or a cuisine (e.g. paneer, millet, kerala)"
        value={query}
        onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
      />
      {query.trim() && (
        <p role="status" className="text-sm text-muted">
          {hits.length ? `${hits.length === SEARCH_LIMIT ? `Top ${SEARCH_LIMIT}` : hits.length} ${hits.length === 1 ? 'match' : 'matches'}` : 'Nothing matches that. Try fewer or different words.'}
        </p>
      )}
      <ul className="divide-y divide-border rounded-2xl border border-border bg-surface empty:hidden">
        {hits.map((h) => (
          <li key={`${h.kind}:${h.id}`}>
            <Link to={h.to} className="flex items-center gap-3 p-3 hover:bg-surface-2">
              <span className="text-2xl" aria-hidden>
                {h.emoji}
              </span>
              <span className="min-w-0 flex-1 font-semibold">{h.name}</span>
              <span className="text-xs text-muted">{h.kind === 'cook' ? 'Cook it' : 'Order it'}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
