import { useId, useMemo, useState, type InputHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';
import { Input } from './primitives';

const MAX_SHOWN = 8;

/** The word being typed: the text after the last comma. */
export function lastTerm(value: string): string {
  return (value.split(',').at(-1) ?? '').trim().toLowerCase();
}

/** Suggestions that start with the term first, then ones that contain it. */
export function suggestMatches(suggestions: readonly string[], term: string): string[] {
  if (!term) return [];
  const starts = suggestions.filter((s) => s.toLowerCase().startsWith(term));
  const contains = suggestions.filter((s) => !s.toLowerCase().startsWith(term) && s.toLowerCase().includes(term));
  return [...starts, ...contains].slice(0, MAX_SHOWN);
}

interface SuggestInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> {
  value: string;
  onValueChange: (value: string) => void;
  suggestions: readonly string[];
  onPick: (suggestion: string) => void;
}

/**
 * A text box with its own suggestion list, pinned under the box at its width. A native <datalist>
 * is placed by the browser and on some phones doesn't line up with the box.
 */
export function SuggestInput({ value, onValueChange, suggestions, onPick, className, ...rest }: SuggestInputProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const term = lastTerm(value);
  const matches = useMemo(() => suggestMatches(suggestions, term), [suggestions, term]);
  const shown = open && matches.length > 0;

  const pick = (s: string) => {
    setOpen(false);
    setActive(-1);
    onPick(s);
  };

  return (
    <div className={cn('relative flex-1', className)}>
      <Input
        {...rest}
        role="combobox"
        aria-expanded={shown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        value={value}
        onChange={(e) => {
          onValueChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (!shown) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((a) => (a + 1) % matches.length);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => (a <= 0 ? matches.length - 1 : a - 1));
          } else if (e.key === 'Enter' && active >= 0) {
            e.preventDefault();
            pick(matches[active]!);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
      />
      {shown && (
        <ul id={listId} role="listbox" className="menu-in absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-border bg-surface p-1 shadow-pop">
          {matches.map((m, i) => (
            <li
              key={m}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              // mousedown, not click: it runs before the box loses focus and closes the list.
              onMouseDown={(e) => {
                e.preventDefault();
                pick(m);
              }}
              className={cn('cursor-pointer rounded-lg px-3 py-2.5 text-sm', i === active ? 'bg-surface-2' : 'hover:bg-surface-2')}
            >
              {m}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
