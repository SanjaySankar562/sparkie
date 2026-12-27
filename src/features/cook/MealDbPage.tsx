import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { api, ApiError } from '@/services/api/client';
import { mealPageUrl, type Meal } from '@/services/meals/types';
import { Button } from '@/components/ui/button';
import { Card, EmptyState } from '@/components/ui/primitives';

type State = { status: 'loading' } | { status: 'done'; meal: Meal } | { status: 'error'; message: string; missing: boolean };

/** A recipe from TheMealDB, fetched live and shown with their text and a credit. */
export default function MealDbPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setState({ status: 'loading' });
    api<Meal>(`/api/meals/${encodeURIComponent(id)}`, { signal: ctrl.signal })
      .then((meal) => setState({ status: 'done', meal }))
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) return;
        const missing = e instanceof ApiError && (e.status === 404 || e.status === 400);
        setState({ status: 'error', missing, message: e instanceof ApiError ? e.message : 'Couldn’t load this recipe.' });
      });
    return () => {
      ctrl.abort();
    };
  }, [id, attempt]);

  const back = (
    <Button variant="ghost" size="sm" className="-ml-2 mb-3" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/cook'))}>
      <ArrowLeft /> Back
    </Button>
  );

  if (state.status === 'loading') {
    return (
      <div role="status" className="w-full max-w-6xl px-4 pt-5 md:px-8 md:pt-8">
        <title>Recipe · Sparkie</title>
        <span className="sr-only">Loading the recipe</span>
        {back}
        <div aria-hidden className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <div className="skeleton aspect-[4/3] w-full rounded-3xl" />
          <div className="space-y-3">
            <div className="skeleton h-4 w-1/3 rounded" />
            <div className="skeleton h-9 w-3/4 rounded-lg" />
            <div className="skeleton h-4 w-full rounded" />
            <div className="skeleton h-4 w-5/6 rounded" />
          </div>
        </div>
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div className="mx-auto max-w-lg px-4 pt-16 pb-6 md:px-8">
        <title>Recipe · Sparkie</title>
        <EmptyState
          emoji="📖"
          title={state.missing ? 'Recipe not found' : 'Couldn’t load this recipe'}
          action={
            state.missing ? (
              <Button asChild>
                <Link to="/search">Back to Search</Link>
              </Button>
            ) : (
              <Button onClick={() => setAttempt((n) => n + 1)}>Try again</Button>
            )
          }
        >
          {state.message}
        </EmptyState>
      </div>
    );
  }

  const { meal } = state;
  return (
    <article className="w-full max-w-6xl px-4 pt-5 md:px-8 md:pt-8">
      {back}
      <div className="reveal grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        {meal.photo ? (
          <img src={meal.photo} alt={meal.name} className="aspect-[4/3] w-full rounded-3xl object-cover" />
        ) : (
          <div className="grid aspect-[4/3] w-full place-items-center rounded-3xl bg-surface-2 text-6xl" aria-hidden>
            🍲
          </div>
        )}
        <div className="space-y-4">
          <p className="text-xs font-semibold tracking-wide text-accent uppercase">{[meal.area, meal.category].filter(Boolean).join(' · ')}</p>
          <title>{`${meal.name} · Sparkie`}</title>
          <h1 className="text-3xl font-bold md:text-4xl">{meal.name}</h1>
          <p className="text-sm text-muted">
            Recipe and photo from{' '}
            <a href={mealPageUrl(meal.id)} target="_blank" rel="noreferrer" className="text-accent underline">
              TheMealDB
            </a>
            , not written or checked by Sparkie. It has no diet or allergen details, so check the ingredients yourself.
          </p>
          <div className="flex flex-wrap gap-2">
            {meal.youtube && (
              <Button variant="outline" asChild>
                <a href={meal.youtube} target="_blank" rel="noreferrer">
                  <ExternalLink /> Video
                </a>
              </Button>
            )}
            {meal.source && (
              <Button variant="outline" asChild>
                <a href={meal.source} target="_blank" rel="noreferrer">
                  <ExternalLink /> Original recipe
                </a>
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card className="h-fit p-5">
          <h2 className="mb-4 text-xl font-semibold">Ingredients</h2>
          <ul className="space-y-1.5 text-sm">
            {meal.ingredients.map((i, n) => (
              <li key={n} className="flex justify-between gap-3 border-b border-border pb-1.5 last:border-0">
                <span>{i.name}</span>
                <span className="text-right text-muted">{i.measure}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 text-xl font-semibold">Method</h2>
          <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed">
            {meal.steps.map((s, n) => (
              <li key={n}>{s}</li>
            ))}
          </ol>
        </Card>
      </div>
    </article>
  );
}
