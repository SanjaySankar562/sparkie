import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { BookOpen, Check, ChefHat, Clock, Flame, Plus, RotateCcw, Share2, Users } from 'lucide-react';
import type { Recipe } from '@/types/food';
import { getRecipe } from '@/services/recipes/catalog';
import { needsPairing, suggestPairings, type SideSuggestion } from '@/services/food-pairings/pairing';
import { coreIngredientIds } from '@/services/recipes/filter';
import { useStore } from '@/services/storage/store';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/primitives';
import { DishImage } from '@/components/shared/DishImage';
import { ingredientName } from '@/services/recipes/quantities';
import { formatMinutes } from '@/utils/format';
import { shareOrCopy } from '@/utils/share';
import { cn } from '@/utils/cn';
import { COST_LABEL, DIET_DOT, DIET_LABEL, SPICE_LABEL, cuisineLabel, labelFor, CATEGORY_OPTIONS } from '@/features/shared/labels';
import { NotForMeButton } from '@/features/shared/NotForMe';
import { AddMissingButton, CookingOrder, IngredientList, useMeal } from './MealPlanView';
import { LiquidHeart } from '@/components/ui/liquid-heart';

export function recipeUrl(recipe: Recipe, people: number, sides: readonly Recipe[]) {
  const q = new URLSearchParams({ people: String(people) });
  if (sides.length) q.set('sides', sides.map((s) => s.id).join(','));
  return `/cook/recipe/${recipe.id}?${q}`;
}

export function DietDot({ diet, className }: { diet: string; className?: string }) {
  return <span className={cn('inline-block size-2.5 shrink-0 rounded-full', DIET_DOT[diet], className)} aria-label={DIET_LABEL[diet]} role="img" />;
}

export function usePairings(recipe: Recipe) {
  const filters = useStore((s) => s.cookFilters);
  const exclusions = useStore((s) => s.exclusions);
  const pantry = useStore((s) => s.pantry);
  return useMemo(
    () =>
      suggestPairings(recipe, {
        diet: filters.diet,
        glutenFree: filters.glutenFree,
        dairyFree: filters.dairyFree,
        maxSpice: filters.spice === 'mild' ? 1 : undefined,
        excludedIngredients: exclusions.ingredients,
        excludedDishes: exclusions.dishes,
        inventory: new Set(pantry),
      }),
    [recipe, filters.diet, filters.glutenFree, filters.dairyFree, filters.spice, exclusions, pantry],
  );
}

export function SideCard({ suggestion, selected, onToggle }: { suggestion: SideSuggestion; selected: boolean; onToggle: () => void }) {
  const r = suggestion.recipe;
  return (
    <li className={cn('flex gap-3 rounded-2xl border p-3 transition-colors', selected ? 'border-accent bg-accent-soft/50' : 'border-dashed border-border bg-surface')}>
      <DishImage name={r.name} emoji={r.emoji} wiki={r.wiki} credit={false} className="size-16 shrink-0 rounded-xl [container-type:inline-size]" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="pt-1 leading-tight font-semibold">
            <DietDot diet={r.diet} className="mr-1.5 mb-0.5" />
            {r.name}
            {r.kind === 'drink' && <Badge className="ml-1.5 align-middle">Drink</Badge>}
          </p>
          <Button variant={selected ? 'primary' : 'outline'} size="sm" className="shrink-0" aria-pressed={selected} aria-label={`${selected ? 'Remove' : 'Add'} ${r.name}`} onClick={onToggle}>
            {selected ? <Check /> : <Plus />}
            {selected ? 'Added' : 'Add'}
          </Button>
        </div>
        <p className="mt-1 text-sm text-muted">{suggestion.reason}</p>
        <p className="mt-1 text-xs text-subtle">
          +{formatMinutes(r.prepMin + r.cookMin)} · {COST_LABEL[r.cost].split(' ')[0]} · {coreIngredientIds(r).map(ingredientName).slice(0, 4).join(', ')}
          {coreIngredientIds(r).length > 4 ? '…' : ''}
        </p>
      </div>
    </li>
  );
}

interface CookResultProps {
  recipe: Recipe;
  onSpinAgain: () => void;
  spinning: boolean;
  /** Ingredient-mode context: what you have / don't. */
  match?: { have: string[]; missing: string[] };
}

export function CookResult({ recipe, onSpinAgain, spinning, match }: CookResultProps) {
  const people = useStore((s) => s.cookFilters.people);
  const favorites = useStore((s) => s.favorites.recipes);
  const toggleFavorite = useStore((s) => s.toggleFavoriteRecipe);
  const suggestions = usePairings(recipe);
  const [sideIds, setSideIds] = useState<string[]>([]);
  useEffect(() => setSideIds([]), [recipe.id]);

  const sides = useMemo(() => sideIds.map((id) => getRecipe(id)).filter((r): r is Recipe => !!r), [sideIds]);
  const meal = useMeal(recipe, sides, people);
  const fav = favorites.includes(recipe.id);
  const isSnackish = recipe.kind !== 'main';
  const category = recipe.categories.map((c) => labelFor(CATEGORY_OPTIONS, c)).slice(0, 2).join(' · ');

  return (
    <motion.div key={recipe.id} initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }} className="space-y-5">
      {/* Main dish */}
      <Card className="overflow-hidden ring-2 ring-accent/40">
        <DishImage name={recipe.name} emoji={recipe.emoji} wiki={recipe.wiki} className="aspect-[16/9] w-full [container-type:inline-size]" />
        <div className="space-y-4 p-5">
          <div>
            <div className="mb-1 flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wide text-accent uppercase">
              <ChefHat className="size-3.5" /> Your pick · {cuisineLabel(recipe.cuisine)}
            </div>
            <h2 className="text-2xl font-bold md:text-3xl">{recipe.name}</h2>
            <p className="mt-1 text-muted">{recipe.description}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Badge>
              <DietDot diet={recipe.diet} className="size-2" /> {DIET_LABEL[recipe.diet]}
            </Badge>
            <Badge>{category}</Badge>
            <Badge>
              <Clock /> {recipe.prepMin} min prep + {recipe.cookMin} min cook
            </Badge>
            <Badge className="capitalize">{recipe.difficulty}</Badge>
            <Badge>
              <Users /> Serves {people}
            </Badge>
            {recipe.spice > 0 && (
              <Badge>
                <Flame /> {SPICE_LABEL[recipe.spice]}
              </Badge>
            )}
            <Badge>{COST_LABEL[recipe.cost]}</Badge>
            {recipe.glutenFree && <Badge>Gluten-free</Badge>}
            {recipe.dairyFree && <Badge>Dairy-free</Badge>}
          </div>
          {match && (
            <p className="text-sm">
              <span className="font-semibold text-success">You have {match.have.length}</span>
              {match.missing.length > 0 ? (
                <>
                  {' '}
                  · <span className="font-semibold">missing {match.missing.length}:</span> <span className="text-muted">{match.missing.map(ingredientName).join(', ')}</span>
                </>
              ) : (
                ' · nothing missing!'
              )}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Button variant="secondary" onClick={onSpinAgain} disabled={spinning}>
              <RotateCcw /> Spin again
            </Button>
            <Button asChild>
              <Link to={recipeUrl(recipe, people, sides)}>
                <BookOpen /> View full recipe
              </Link>
            </Button>
            <Button variant="outline" aria-pressed={fav} onClick={() => toggleFavorite(recipe.id)}>
              <LiquidHeart filled={fav} className={cn(fav && 'text-accent')} /> {fav ? 'Saved' : 'Save'}
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                shareOrCopy({
                  title: recipe.name,
                  text: `Tonight: ${recipe.name}${sides.length ? ` with ${sides.map((s) => s.name).join(' & ')}` : ''} — picked by Sparkie`,
                  url: new URL(recipeUrl(recipe, people, sides), window.location.origin).toString(),
                })
              }
            >
              <Share2 /> Share
            </Button>
            <NotForMeButton id={recipe.id} name={recipe.name} />
          </div>
        </div>
      </Card>

      {/* Sides — kept visually separate from the main pick */}
      {needsPairing(recipe) ? (
        <section aria-labelledby="pairings-title" className="rounded-3xl bg-surface-2/70 p-4 md:p-5">
          <h3 id="pairings-title" className="text-lg font-semibold">
            {isSnackish ? 'Perfect pairings' : 'Complete your meal'}
          </h3>
          <p className="mb-3 text-sm text-muted">
            {suggestions.length ? `Optional — ${recipe.name} is traditionally enjoyed with these. Add any, or skip and cook just the main.` : 'No pairings match your diet and exclusions — the main works on its own.'}
          </p>
          <ul className="space-y-2.5">
            {suggestions.map((s) => (
              <SideCard key={s.recipe.id} suggestion={s} selected={sideIds.includes(s.recipe.id)} onToggle={() => setSideIds((ids) => (ids.includes(s.recipe.id) ? ids.filter((x) => x !== s.recipe.id) : [...ids, s.recipe.id]))} />
            ))}
          </ul>
        </section>
      ) : (
        <p className="rounded-2xl bg-surface-2/70 px-4 py-3 text-sm text-muted">✨ {recipe.name} is a complete {recipe.kind === 'main' ? 'meal' : 'treat'} on its own — no sides needed.</p>
      )}

      {/* The meal */}
      <Card className="space-y-5 p-5">
        <h3 className="text-lg font-semibold">{sides.length ? `Your meal: ${[recipe, ...sides].map((r) => r.name).join(' + ')}` : 'Cooking plan'}</h3>
        <CookingOrder main={recipe} sides={sides} people={people} />
        <details className="group">
          <summary className="cursor-pointer list-none font-semibold [&::-webkit-details-marker]:hidden">
            Ingredients for {people} {people === 1 ? 'person' : 'people'} ({meal.ingredients.filter((i) => !i.staple).length}) <span className="text-sm font-normal text-accent group-open:hidden">Show</span>
          </summary>
          <div className="pt-3">
            <IngredientList ingredients={meal.ingredients} />
          </div>
        </details>
        <AddMissingButton ingredients={meal.ingredients} className="w-full sm:w-auto" />
      </Card>
    </motion.div>
  );
}
