import { useId, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { INGREDIENTS, ingredientInfo, matchIngredient } from '@/services/ingredients/catalog';
import type { InventoryMatch } from '@/services/ingredients/inventory';
import { ingredientName } from '@/services/recipes/quantities';
import { useStore } from '@/services/storage/store';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/primitives';
import { SuggestInput } from '@/components/ui/SuggestInput';
import { cn } from '@/utils/cn';

const SUGGESTIONS = INGREDIENTS.filter((i) => !i.staple).map((i) => i.name);

/** autoFocus: put the cursor in the box when it appears, so phones open the keyboard. */
export function PantryEditor({ autoFocus = false }: { autoFocus?: boolean }) {
  const pantry = useStore((s) => s.pantry);
  const addToPantry = useStore((s) => s.addToPantry);
  const removeFromPantry = useStore((s) => s.removeFromPantry);
  const setPantry = useStore((s) => s.setPantry);
  const [text, setText] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const listId = useId();

  const add = (value: string) => {
    const names = value.split(',').map((t) => t.trim()).filter(Boolean);
    if (!names.length) return;
    const found: string[] = [];
    const unknown: string[] = [];
    for (const n of names) {
      const id = matchIngredient(n);
      if (id) found.push(id);
      else unknown.push(n);
    }
    if (found.length) addToPantry(found);
    if (unknown.length) toast.warning(`Not in our ingredient list: ${unknown.join(', ')}`, { description: 'Try a more common name, e.g. “capsicum” or “paneer”.' });
    setText('');
  };

  return (
    <div className="space-y-4">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add(text);
        }}
      >
        <label htmlFor={`${listId}-input`} className="sr-only">
          Add an ingredient
        </label>
        <SuggestInput
          id={`${listId}-input`}
          autoFocus={autoFocus}
          value={text}
          onValueChange={setText}
          suggestions={SUGGESTIONS}
          // Picking a suggestion adds it (and anything typed before it) straight away.
          onPick={(name) => add([...text.split(',').slice(0, -1), name].join(','))}
          placeholder="e.g. paneer"
        />
        <Button type="submit" variant="secondary" aria-label="Add ingredient">
          <Plus /> Add
        </Button>
      </form>
      {pantry.length > 0 ? (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold">
              In your kitchen <span className="text-muted">({pantry.length})</span>
            </p>
            {confirmClear ? (
              <span className="flex gap-2">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setPantry([]);
                    setConfirmClear(false);
                  }}
                >
                  Yes, clear all {pantry.length}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmClear(false)}>
                  Cancel
                </Button>
              </span>
            ) : (
              <Button variant="link" size="sm" onClick={() => setConfirmClear(true)}>
                Clear all
              </Button>
            )}
          </div>
          <ul className="flex flex-wrap gap-1.5">
            {pantry.map((id) => (
              <li key={id}>
                <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft py-1 pr-1 pl-3 text-sm text-accent-soft-fg">
                  {ingredientInfo(id)?.name ?? id}
                  <button type="button" onClick={() => removeFromPantry(id)} className="grid size-5 place-items-center rounded-full hover:bg-fg/10" aria-label={`Remove ${ingredientInfo(id)?.name ?? id}`}>
                    <X className="size-3" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-muted">Add what you have — we’ll rank dishes by how many of your ingredients they use.</p>
      )}
    </div>
  );
}

export function MatchList({ matches, selectedId, onSelect }: { matches: InventoryMatch[]; selectedId?: string; onSelect: (m: InventoryMatch) => void }) {
  const pantry = useStore((s) => s.pantry);
  if (pantry.length === 0) return null;
  if (matches.length === 0) {
    return (
      <EmptyState emoji="🧺" title="No dishes use these yet">
        None of the dishes that match your filters use these ingredients. Add more, or loosen the filters.
      </EmptyState>
    );
  }
  return (
    <div>
      <p className="mb-2 text-sm font-semibold">Best matches for what you have</p>
      <ul className="space-y-2">
        {matches.slice(0, 12).map((m) => {
          const total = m.have.length + m.missing.length;
          return (
            <li key={m.recipe.id}>
              <button
                type="button"
                onClick={() => onSelect(m)}
                aria-pressed={selectedId === m.recipe.id}
                className={cn('flex w-full items-center gap-3 rounded-2xl border bg-surface p-3 text-left transition-colors hover:bg-surface-2', selectedId === m.recipe.id ? 'border-accent' : 'border-border')}
              >
                <span className="text-2xl" aria-hidden>
                  {m.recipe.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{m.recipe.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {m.missing.length ? `Missing: ${m.missing.map(ingredientName).join(', ')}` : 'You have everything (plus pantry basics)'}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-sm font-bold text-success tabular-nums">
                    {m.have.length}/{total}
                  </span>
                  <span className="block text-[10px] text-subtle uppercase">you have</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
