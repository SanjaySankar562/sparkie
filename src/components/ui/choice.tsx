import * as React from 'react';
import { Check, ChevronDown, Minus, Plus } from 'lucide-react';
import { cn } from '@/utils/cn';

const chipClass =
  'inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors select-none disabled:opacity-50';

function chipState(on: boolean) {
  return on ? 'border-accent bg-accent-soft text-accent-soft-fg' : 'border-border bg-surface text-fg hover:bg-surface-2';
}

export interface Option<T extends string> {
  value: T;
  label: string;
  emoji?: string;
}

/** Multi-select chips. Empty selection means "any". */
export function ChipGroup<T extends string>({ label, options, value, onChange, className }: { label: string; options: readonly Option<T>[]; value: readonly T[]; onChange: (v: T[]) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn('flex flex-wrap gap-2', className)}>
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
            className={cn(chipClass, chipState(on))}
          >
            {o.emoji && <span aria-hidden>{o.emoji}</span>}
            {o.label}
            {on && <Check className="size-3.5" aria-hidden />}
          </button>
        );
      })}
    </div>
  );
}

/** Single-select chips (radio semantics). */
export function Segmented<T extends string>({ label, options, value, onChange, className }: { label: string; options: readonly Option<T>[]; value: T; onChange: (v: T) => void; className?: string }) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (i + delta + options.length) % options.length;
    onChange(options[next]!.value);
    refs.current[next]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className={cn('flex flex-wrap gap-2', className)}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onKeyDown={(e) => onKey(e, i)}
            onClick={() => onChange(o.value)}
            className={cn(chipClass, chipState(on))}
          >
            {o.emoji && <span aria-hidden>{o.emoji}</span>}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Stepper({ label, value, min = 1, max = 20, onChange, suffix }: { label: string; value: number; min?: number; max?: number; onChange: (v: number) => void; suffix?: (n: number) => string }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-border bg-surface p-1" role="group" aria-label={label}>
      <button type="button" className="grid size-8 place-items-center rounded-full hover:bg-surface-2 disabled:opacity-40" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Fewer — ${label}`}>
        <Minus className="size-4" />
      </button>
      <output className="min-w-16 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
        {suffix ? ` ${suffix(value)}` : ''}
      </output>
      <button type="button" className="grid size-8 place-items-center rounded-full hover:bg-surface-2 disabled:opacity-40" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`More — ${label}`}>
        <Plus className="size-4" />
      </button>
    </div>
  );
}

/** Collapsible filter group built on <details> (keyboard and screen-reader friendly for free). */
export function FilterSection({ title, summary, defaultOpen, children }: { title: string; summary?: string; defaultOpen?: boolean; children: React.ReactNode }) {
  return (
    <details className="group border-b border-border py-3 last:border-0" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg py-1 [&::-webkit-details-marker]:hidden">
        <span className="shrink-0 font-semibold whitespace-nowrap">{title}</span>
        <span className="flex min-w-0 items-center gap-2 text-sm text-muted">
          {summary && <span className="truncate">{summary}</span>}
          <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
        </span>
      </summary>
      <div className="space-y-3 pt-3">{children}</div>
    </details>
  );
}

export function FieldLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-semibold tracking-wide text-muted uppercase">{children}</p>;
}
