import { useMemo } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { ArrowLeft, Check, Clock, Plus, Share2, Users } from 'lucide-react';
import type { Recipe } from '@/types/food';
import { getRecipe } from '@/services/recipes/catalog';
import { needsPairing } from '@/services/food-pairings/pairing';
import { useStore } from '@/services/storage/store';
import { Button } from '@/components/ui/button';
import { Stepper } from '@/components/ui/choice';
import { Badge, Card, EmptyState } from '@/components/ui/primitives';
import { DishImage } from '@/components/shared/DishImage';
import { shareOrCopy } from '@/utils/share';
import { cn } from '@/utils/cn';
import { COST_LABEL, DIET_LABEL, cuisineLabel } from '@/features/shared/labels';
import { AddMissingButton, CookingOrder, IngredientList, MealSteps, useMeal } from './MealPlanView';
import { DietDot, recipeUrl, usePairings } from './CookResult';
import { LiquidHeart } from '@/components/ui/liquid-heart';

export default function RecipePage() {
  const { id = '' } = useParams();
  const recipe = getRecipe(id);
  if (!recipe || recipe.kind === 'side') {
    return (
      <div className="mx-auto max-w-lg px-4 pt-16 pb-6 md:px-8">
        <title>Recipe not found · Sparkie</title>
        <EmptyState
          emoji="📖"
          title="Recipe not found"
          action={
            <Button asChild>
              <Link to="/cook">Back to Cook</Link>
            </Button>
          }
        >
          This recipe link doesn’t match anything in Sparkie’s recipe collection.
        </EmptyState>
      </div>
    );
  }
  return <RecipeView recipe={recipe} />;
}

function RecipeView({ recipe }: { recipe: Recipe }) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const defaultPeople = useStore((s) => s.cookFilters.people);
  const favorites = useStore((s) => s.favorites.recipes);
  const toggleFavorite = useStore((s) => s.toggleFavoriteRecipe);
  const suggestions = usePairings(recipe);

  const people = Math.min(20, Math.max(1, Number(params.get('people')) || defaultPeople));
  const sidesKey = params.get('sides') ?? '';
  const sideIds = sidesKey.split(',').filter(Boolean);
  const sides = useMemo(
    () => sidesKey.split(',').map((sid) => getRecipe(sid)).filter((r): r is Recipe => !!r && r.id !== recipe.id),
    [sidesKey, recipe.id],
  );
  const meal = useMeal(recipe, sides, people);
  const fav = favorites.includes(recipe.id);

  const update = (next: { people?: number; sides?: string[] }) => {
    const q = new URLSearchParams(params);
    if (next.people !== undefined) q.set('people', String(next.people));
    if (next.sides !== undefined) {
      if (next.sides.length) q.set('sides', next.sides.join(','));
      else q.delete('sides');
    }
    setParams(q, { replace: true, preventScrollReset: true });
  };

  const sideOptions = [...suggestions.map((s) => s.recipe), ...sides.filter((s) => !suggestions.some((x) => x.recipe.id === s.id))];

  return (
    <article className="w-full max-w-6xl px-4 pt-5 md:px-8 md:pt-8">
      <Button variant="ghost" size="sm" className="-ml-2 mb-3" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/cook'))}>
        <ArrowLeft /> Back
      </Button>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <DishImage name={recipe.name} emoji={recipe.emoji} wiki={recipe.wiki} className="aspect-[4/3] w-full rounded-3xl [container-type:inline-size]" />
        <div className="space-y-4">
          <p className="text-xs font-semibold tracking-wide text-accent uppercase">{cuisineLabel(recipe.cuisine)}</p>
          <title>{`${recipe.name} · Sparkie`}</title>
          <h1 className="text-3xl font-bold md:text-4xl">{recipe.name}</h1>
          <p className="text-muted">{recipe.description}</p>
          <div className="flex flex-wrap gap-1.5">
            <Badge>
              <DietDot diet={recipe.diet} className="size-2" /> {DIET_LABEL[recipe.diet]}
            </Badge>
            <Badge>
              <Clock /> {recipe.prepMin} + {recipe.cookMin} min
            </Badge>
            <Badge className="capitalize">{recipe.difficulty}</Badge>
            <Badge>{COST_LABEL[recipe.cost]}</Badge>
            {recipe.glutenFree && <Badge>Gluten-free</Badge>}
            {recipe.dairyFree && <Badge>Dairy-free</Badge>}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5 text-sm font-medium">
              <Users className="size-4" /> Cooking for
            </span>
            <Stepper label="Number of people" value={people} min={1} max={20} onChange={(n) => update({ people: n })} suffix={(n) => (n === 1 ? 'person' : 'people')} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" aria-pressed={fav} onClick={() => toggleFavorite(recipe.id)}>
              <LiquidHeart filled={fav} className={cn(fav && 'text-accent')} /> {fav ? 'Saved' : 'Save to favourites'}
            </Button>
            <AddMissingButton ingredients={meal.ingredients} />
            <Button
              variant="outline"
              onClick={() => shareOrCopy({ title: recipe.name, text: `${recipe.name} — recipe on Sparkie`, url: new URL(recipeUrl(recipe, people, sides), window.location.origin).toString() })}
            >
              <Share2 /> Share
            </Button>
          </div>
        </div>
      </div>

      {needsPairing(recipe) && sideOptions.length > 0 && (
        <section className="mt-8 rounded-3xl bg-surface-2/70 p-4 md:p-5" aria-labelledby="sides-title">
          <h2 id="sides-title" className="text-lg font-semibold">
            Add a side dish
          </h2>
          <p className="mb-3 text-sm text-muted">Sides are merged into the ingredients, timings and steps below.</p>
          <div className="flex flex-wrap gap-2">
            {sideOptions.map((s) => {
              const on = sides.some((x) => x.id === s.id);
              return (
                <Button key={s.id} variant={on ? 'primary' : 'outline'} size="sm" aria-pressed={on} onClick={() => update({ sides: on ? sideIds.filter((x) => x !== s.id) : [...sideIds, s.id] })}>
                  {on ? <Check /> : <Plus />} {s.emoji} {s.name}
                </Button>
              );
            })}
          </div>
        </section>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card className="h-fit p-5 lg:sticky lg:top-6">
          <h2 className="mb-4 text-xl font-semibold">
            Ingredients <span className="text-base font-normal text-muted">· {people} {people === 1 ? 'person' : 'people'}</span>
          </h2>
          <IngredientList ingredients={meal.ingredients} />
        </Card>
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-4 text-xl font-semibold">{sides.length ? 'Timing & cooking order' : 'Timing'}</h2>
            <CookingOrder main={recipe} sides={sides} people={people} />
          </Card>
          <Card className="p-5">
            <h2 className="mb-4 text-xl font-semibold">Method</h2>
            <MealSteps main={recipe} sides={sides} />
          </Card>
          <p className="text-xs text-subtle">Sparkie’s recipes are written for the app as practical home-cooking guides. Taste and adjust salt and spice as you go.</p>
        </div>
      </div>
    </article>
  );
}
