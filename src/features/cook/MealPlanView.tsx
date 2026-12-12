import { useMemo } from 'react';
import { CalendarClock, Check, Clock, ListPlus, Plus } from 'lucide-react';
import { toast } from 'sonner';
import type { DishKind, Recipe } from '@/types/food';
import { buildMeal } from '@/services/food-pairings/meal';
import { formatAmounts, type CombinedIngredient } from '@/services/recipes/quantities';
import type { Aisle } from '@/services/ingredients/catalog';
import { useStore } from '@/services/storage/store';
import { Button } from '@/components/ui/button';
import { Badge, Notice } from '@/components/ui/primitives';
import { formatMinutes } from '@/utils/format';
import { cn } from '@/utils/cn';
import { DIET_LABEL } from '@/features/shared/labels';

const AISLE_ORDER: Aisle[] = ['produce', 'dairy', 'meat', 'grains', 'pulses', 'bakery', 'spices', 'pantry'];
const AISLE_LABEL: Record<Aisle, string> = {
  produce: 'Fruit & vegetables',
  dairy: 'Dairy & eggs',
  meat: 'Meat & fish',
  grains: 'Rice, flour & grains',
  pulses: 'Dals & pulses',
  bakery: 'Bread & bakery',
  spices: 'Spices',
  pantry: 'Pantry',
};

// The picked dish is labelled by what it is, so a dessert or drink isn't called "Main".
const KIND_LABEL: Record<DishKind, string> = { main: 'Main', snack: 'Snack', dessert: 'Dessert', drink: 'Drink', side: 'Side' };

export function useMeal(main: Recipe, sides: readonly Recipe[], people: number) {
  return useMemo(() => buildMeal(main, sides, people), [main, sides, people]);
}

/** Add what's missing (not in the pantry, not a staple) to the shopping list. */
export function useAddMissingToShopping() {
  const pantry = useStore((s) => s.pantry);
  const addShopping = useStore((s) => s.addShopping);
  return (ingredients: CombinedIngredient[]) => {
    const missing = ingredients.filter((i) => !i.staple && !i.optional && !pantry.includes(i.id));
    if (missing.length === 0) {
      toast.success('You have everything you need');
      return;
    }
    const added = addShopping(missing.map((i) => ({ name: i.name, amount: formatAmounts(i.amounts, i.toTaste), ingredientId: i.id, from: i.usedIn.join(', ') })));
    toast.success(added ? `Added ${added} item${added === 1 ? '' : 's'} to your shopping list` : 'Already on your shopping list');
  };
}

export function IngredientList({ ingredients }: { ingredients: CombinedIngredient[] }) {
  const pantry = useStore((s) => s.pantry);
  const addToPantry = useStore((s) => s.addToPantry);
  const removeFromPantry = useStore((s) => s.removeFromPantry);
  const multiDish = new Set(ingredients.flatMap((i) => i.usedIn)).size > 1;
  const main = ingredients.filter((i) => !i.staple);
  const staples = ingredients.filter((i) => i.staple);

  return (
    <div className="space-y-4">
      {AISLE_ORDER.map((aisle) => {
        const rows = main.filter((i) => i.aisle === aisle);
        if (!rows.length) return null;
        return (
          <div key={aisle}>
            <p className="mb-1 text-xs font-semibold tracking-wide text-muted uppercase">{AISLE_LABEL[aisle]}</p>
            <ul className="divide-y divide-border rounded-xl border border-border">
              {rows.map((i) => {
                const have = pantry.includes(i.id);
                return (
                  <li key={i.id} className="flex items-center gap-3 px-3 py-2">
                    <button
                      type="button"
                      onClick={() => (have ? removeFromPantry(i.id) : addToPantry([i.id]))}
                      aria-pressed={have}
                      aria-label={have ? `${i.name}: you have this. Mark as missing` : `${i.name}: missing. Mark as in your kitchen`}
                      className={cn('grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors', have ? 'border-success bg-success text-white' : 'border-border hover:border-fg')}
                    >
                      {have && <Check className="size-3.5" strokeWidth={3} />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={cn('text-sm font-medium', have && 'text-muted')}>
                        {i.name}
                        {i.optional && <span className="ml-1 text-xs font-normal text-muted">(optional)</span>}
                      </p>
                      {multiDish && <p className="truncate text-xs text-subtle">{i.usedIn.join(' · ')}</p>}
                    </div>
                    <span className="shrink-0 text-sm text-muted tabular-nums">{formatAmounts(i.amounts, i.toTaste)}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
      {staples.length > 0 && (
        <p className="text-xs text-muted">
          Pantry basics (assumed): {staples.map((s) => `${s.name.toLowerCase()}${s.amounts.length ? ` ${formatAmounts(s.amounts)}` : ''}`).join(', ')}.
        </p>
      )}
      <p className="text-xs text-subtle">Tick what you already have — it’s saved to your kitchen inventory.</p>
    </div>
  );
}

export function CookingOrder({ main, sides, people }: { main: Recipe; sides: readonly Recipe[]; people: number }) {
  const meal = useMeal(main, sides, people);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Badge variant="accent">
          <Clock /> Ready in about {formatMinutes(meal.readyInMinutes)}
        </Badge>
        {meal.items.length > 1 && <Badge>{formatMinutes(meal.handsOnMinutes)} if cooked one after another</Badge>}
        <Badge>{DIET_LABEL[meal.diet]}</Badge>
        {meal.glutenFree && <Badge>Gluten-free</Badge>}
        {meal.dairyFree && <Badge>Dairy-free</Badge>}
      </div>
      <ul className="space-y-1.5">
        {meal.items.map(({ recipe, role }) => (
          <li key={recipe.id} className="flex items-center gap-2 text-sm">
            <span aria-hidden>{recipe.emoji}</span>
            <span className="font-medium">{recipe.name}</span>
            <Badge variant={role === 'main' ? 'accent' : 'outline'}>{role === 'main' ? KIND_LABEL[recipe.kind] : 'Side'}</Badge>
            <span className="ml-auto text-muted tabular-nums">
              {recipe.prepMin} + {recipe.cookMin} min
            </span>
          </li>
        ))}
      </ul>
      {meal.advanceNotes.map((n) => (
        <Notice key={n.recipeName} tone="warning" title={`Plan ahead for ${n.recipeName}`}>
          {n.note}
        </Notice>
      ))}
      {meal.schedule.length > 1 && (
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <CalendarClock className="size-4" /> Cooking order — everything ready together
          </p>
          <ol className="relative space-y-3 border-l-2 border-accent-soft pl-4">
            {meal.schedule.map((s, i) => (
              <li key={i} className="text-sm">
                <span className="absolute -left-[7px] mt-1.5 size-3 rounded-full bg-accent" aria-hidden />
                <span className="mr-2 font-semibold text-accent tabular-nums">{s.atMinute === 0 ? 'Start' : `+${s.atMinute} min`}</span>
                {s.label}
              </li>
            ))}
          </ol>
          <p className="mt-2 text-xs text-subtle">Assumes you can keep two things going at once. Waiting time such as soaking or fermenting isn’t included.</p>
        </div>
      )}
    </div>
  );
}

export function MealSteps({ main, sides }: { main: Recipe; sides: readonly Recipe[] }) {
  return (
    <div className="space-y-6">
      {[main, ...sides].map((r, idx) => (
        <section key={r.id} aria-labelledby={`steps-${r.id}`}>
          <h3 id={`steps-${r.id}`} className="mb-2 flex items-center gap-2 text-base font-semibold">
            <span aria-hidden>{r.emoji}</span> {r.name}
            <Badge variant={idx === 0 ? 'accent' : 'outline'}>{idx === 0 ? KIND_LABEL[r.kind] : 'Side'}</Badge>
          </h3>
          <ol className="space-y-2.5">
            {r.steps.map((step, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-bold tabular-nums">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

export function AddMissingButton({ ingredients, className }: { ingredients: CombinedIngredient[]; className?: string }) {
  const pantry = useStore((s) => s.pantry);
  const add = useAddMissingToShopping();
  const missing = ingredients.filter((i) => !i.staple && !i.optional && !pantry.includes(i.id)).length;
  return (
    <Button variant="soft" className={className} onClick={() => add(ingredients)}>
      {missing ? <ListPlus /> : <Plus />}
      {missing ? `Add ${missing} missing to shopping list` : 'Nothing missing'}
    </Button>
  );
}
