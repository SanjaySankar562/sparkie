import { Link } from 'react-router';
import { BookOpen, Dices, ExternalLink } from 'lucide-react';
import { WORLD_CUISINES, mealPageUrl, type MealSummary, type WorldCuisine } from '@/services/meals/types';
import { Button } from '@/components/ui/button';
import { Card, Notice } from '@/components/ui/primitives';

// World dishes: the Cook wheel spins over one of TheMealDB's cuisines instead of Sparkie's own dishes.

export const DEFAULT_WORLD = 'Italian';
export const WORLD_EMOJI = '🌍';
export const worldCuisine = (label: string | null): WorldCuisine | undefined => WORLD_CUISINES.find((c) => c.label === label);
/** Wheel and history id of a TheMealDB dish, so it can't clash with a Sparkie recipe id. */
export const worldItemId = (id: string) => `mealdb-${id}`;
/** "an Indian", "a Thai". */
export const withArticle = (label: string) => `${/^[AEIOU]/.test(label) ? 'an' : 'a'} ${label}`;
export const mealIdOf = (itemId: string) => (itemId.startsWith('mealdb-') ? itemId.slice('mealdb-'.length) : null);

export function WorldPicker({ value, onChange }: { value: string; onChange: (label: string) => void }) {
  return (
    <div className="space-y-3">
      <label htmlFor="world-cuisine" className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Cuisine</span>
        <select
          id="world-cuisine"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-base text-fg outline-none sm:text-sm focus-visible:ring-2 focus-visible:ring-ring"
        >
          {WORLD_CUISINES.map((c) => (
            <option key={c.label} value={c.label}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <WorldNote />
    </div>
  );
}

export function WorldNote() {
  return (
    <Notice>
      These dishes come from{' '}
      <a href="https://www.themealdb.com" target="_blank" rel="noreferrer" className="font-medium underline underline-offset-2">
        TheMealDB
      </a>
      . Your filters don’t apply to them, and their diet and allergens aren’t checked.
    </Notice>
  );
}

export function WorldResult({ meal, cuisine, spinning, onSpinAgain }: { meal: MealSummary; cuisine: string; spinning: boolean; onSpinAgain: () => void }) {
  return (
    <Card className="overflow-hidden">
      {meal.photo ? (
        <img src={meal.photo} alt="" className="aspect-[16/9] w-full object-cover" />
      ) : (
        <div className="grid aspect-[16/9] w-full place-items-center bg-surface-2 text-6xl" aria-hidden>
          {WORLD_EMOJI}
        </div>
      )}
      <div className="space-y-4 p-5">
        <div>
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">{cuisine} · from TheMealDB</p>
          <h2 className="mt-1 text-2xl font-bold">{meal.name}</h2>
        </div>
        <p className="text-sm text-muted">Diet and allergens aren’t checked for this dish: read its ingredients before you cook.</p>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link to={`/cook/meal/${meal.id}`}>
              <BookOpen /> Open the recipe
            </Link>
          </Button>
          <Button variant="outline" onClick={onSpinAgain} disabled={spinning}>
            <Dices /> Spin again
          </Button>
          <Button variant="ghost" asChild>
            <a href={mealPageUrl(meal.id)} target="_blank" rel="noreferrer">
              <ExternalLink /> TheMealDB
            </a>
          </Button>
        </div>
      </div>
    </Card>
  );
}
