import { Link } from 'react-router';
import { BookOpen, Dices, ExternalLink } from 'lucide-react';
import { mealPageUrl } from '@/services/meals/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/primitives';
import { MEALDB_EMOJI, type MealDbDish } from './mealDbDishes';

/** The Cook result when the wheel lands on a TheMealDB dish. */
export function MealDbResult({ meal, spinning, onSpinAgain }: { meal: MealDbDish; spinning: boolean; onSpinAgain: () => void }) {
  return (
    <Card className="overflow-hidden">
      {meal.photo ? (
        <img src={meal.photo} alt="" className="aspect-[16/9] w-full object-cover" />
      ) : (
        <div className="grid aspect-[16/9] w-full place-items-center bg-surface-2 text-6xl" aria-hidden>
          {MEALDB_EMOJI}
        </div>
      )}
      <div className="space-y-4 p-5">
        <div>
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">{meal.cuisine} · from TheMealDB</p>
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
