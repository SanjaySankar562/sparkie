import { useState } from 'react';
import { Link } from 'react-router';
import { Check, Copy, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useStore, type HistoryKind } from '@/services/storage/store';
import { getRecipe } from '@/services/recipes/catalog';
import { Button } from '@/components/ui/button';
import { EmptyState, SectionTitle } from '@/components/ui/primitives';
import { PantryEditor } from '@/features/cook/IngredientsMode';
import { cn } from '@/utils/cn';

export function ShoppingTab() {
  const items = useStore((s) => s.shopping);
  const toggle = useStore((s) => s.toggleShopping);
  const remove = useStore((s) => s.removeShopping);
  const clear = useStore((s) => s.clearShopping);
  const addToPantry = useStore((s) => s.addToPantry);
  const checked = items.filter((i) => i.checked);

  const copy = async () => {
    const text = items.filter((i) => !i.checked).map((i) => `• ${i.name}${i.amount ? ` — ${i.amount}` : ''}`).join('\n');
    try {
      await navigator.clipboard.writeText(`Shopping list\n${text}`);
      toast.success('Shopping list copied');
    } catch {
      toast.error('Couldn’t copy the list');
    }
  };

  return (
    <div className="space-y-8">
      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <SectionTitle>Shopping list</SectionTitle>
          {items.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => void copy()}>
              <Copy /> Copy
            </Button>
          )}
        </div>
        {items.length === 0 ? (
          <EmptyState emoji="🛒" title="Nothing to buy">
            Use “Add missing to shopping list” on a dish and the ingredients you don’t have land here.
          </EmptyState>
        ) : (
          <>
            <ul className="divide-y divide-border rounded-2xl border border-border bg-surface">
              {items.map((i) => (
                <li key={i.id} className="flex items-center gap-3 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => toggle(i.id)}
                    aria-pressed={i.checked}
                    aria-label={i.checked ? `Uncheck ${i.name}` : `Check off ${i.name}`}
                    className={cn('grid size-6 shrink-0 place-items-center rounded-full border-2', i.checked ? 'border-success bg-success text-white' : 'border-border hover:border-fg')}
                  >
                    {i.checked && <Check className="size-3.5" strokeWidth={3} />}
                  </button>
                  <div className={cn('min-w-0 flex-1', i.checked && 'text-muted line-through')}>
                    <p className="text-sm font-medium">{i.name}</p>
                    {i.from && <p className="truncate text-xs text-subtle no-underline">For {i.from}</p>}
                  </div>
                  <span className="shrink-0 text-sm text-muted tabular-nums">{i.amount}</span>
                  <Button variant="ghost" size="icon-sm" aria-label={`Remove ${i.name}`} onClick={() => remove(i.id)}>
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              {checked.length > 0 && (
                <Button
                  variant="soft"
                  size="sm"
                  onClick={() => {
                    addToPantry(checked.flatMap((i) => (i.ingredientId ? [i.ingredientId] : [])));
                    clear(true);
                    toast.success('Moved bought items to your kitchen');
                  }}
                >
                  <Check /> Bought — move {checked.length} to my kitchen
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => clear(false)}>
                Clear list
              </Button>
            </div>
          </>
        )}
      </section>

      <section>
        <SectionTitle className="mb-1">In my kitchen</SectionTitle>
        <p className="mb-3 text-sm text-muted">Your ingredient inventory. Cook → “Use my ingredients” ranks dishes by what’s here.</p>
        <PantryEditor />
      </section>
    </div>
  );
}

const KIND_LABEL: Record<HistoryKind, string> = { cook: 'Cook', order: 'Order', watch: 'Watch' };

const dayFormat = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const timeFormat = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' });

export function HistoryTab() {
  const history = useStore((s) => s.history);
  const clearHistory = useStore((s) => s.clearHistory);
  const [confirmClear, setConfirmClear] = useState(false);
  if (history.length === 0) {
    return (
      <EmptyState emoji="🕰️" title="No picks yet">
        Everything the wheel picks for you is listed here, so you can find it again.
      </EmptyState>
    );
  }
  const groups = new Map<string, typeof history>();
  for (const h of history) {
    const key = dayFormat.format(h.at);
    groups.set(key, [...(groups.get(key) ?? []), h]);
  }
  return (
    <div className="space-y-6">
      {[...groups].map(([day, entries]) => (
        <section key={day}>
          <p className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">{day}</p>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-surface">
            {entries.map((h) => {
              const to = h.kind === 'cook' && getRecipe(h.refId) ? `/cook/recipe/${h.refId}` : null;
              return (
                <li key={`${h.at}-${h.refId}`} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="text-xl" aria-hidden>
                    {h.emoji}
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    {to ? (
                      <Link to={to} className="font-medium hover:underline">
                        {h.title}
                      </Link>
                    ) : (
                      <span className="font-medium">{h.title}</span>
                    )}
                    <span className="block text-xs text-muted">
                      {KIND_LABEL[h.kind]} pick · {timeFormat.format(h.at)}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {confirmClear ? (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              clearHistory();
              setConfirmClear(false);
            }}
          >
            <Trash2 /> Yes, clear all {history.length}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setConfirmClear(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <Button variant="ghost" size="sm" onClick={() => setConfirmClear(true)}>
          <Trash2 /> Clear history
        </Button>
      )}
    </div>
  );
}
