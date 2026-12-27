import * as React from 'react';
import { Label as LabelPrimitive, Switch as SwitchPrimitive } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import { Info, LoaderCircle, TriangleAlert } from 'lucide-react';
import { cn } from '@/utils/cn';

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-2xl border border-border bg-surface shadow-card', className)} {...props} />;
}

const badgeVariants = cva('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium [&_svg]:size-3', {
  variants: {
    variant: {
      neutral: 'bg-surface-2 text-muted',
      accent: 'bg-accent-soft text-accent-soft-fg',
      outline: 'border border-border text-muted',
      success: 'bg-success/12 text-success',
      warning: 'bg-warning/12 text-warning',
    },
  },
  defaultVariants: { variant: 'neutral' },
});

export function Badge({ className, variant, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      // 16px on phones: iPhones zoom the page into any smaller text box.
      'h-11 w-full rounded-xl border border-border bg-surface px-3 text-base text-fg sm:text-sm placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';

function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return <LabelPrimitive.Root className={cn('text-sm font-medium text-fg', className)} {...props} />;
}

const SQUASH_MS = 320;

export function Switch({ className, checked, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  const thumb = React.useRef<HTMLSpanElement>(null);
  const was = React.useRef(checked);
  // Toggle squash: the knob stretches while it slides, then lands round. Not on first render.
  React.useEffect(() => {
    if (was.current === checked) return;
    was.current = checked;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    thumb.current?.animate([{ scale: '1 1' }, { scale: '1.4 0.86', offset: 0.4 }, { scale: '1 1' }], { duration: SQUASH_MS, easing: 'cubic-bezier(.3,.7,.3,1)' });
  }, [checked]);
  return (
    <SwitchPrimitive.Root
      checked={checked}
      className={cn(
        'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent bg-surface-3 transition-colors data-[state=checked]:bg-accent disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb ref={thumb} className="pointer-events-none block size-5 rounded-full bg-white shadow transition-[translate] duration-300 ease-[cubic-bezier(.3,.7,.3,1)] data-[state=checked]:translate-x-5" />
    </SwitchPrimitive.Root>
  );
}

/** A labelled on/off row. */
export function SwitchRow({ id, label, hint, checked, onCheckedChange }: { id: string; label: string; hint?: string; checked: boolean; onCheckedChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div className="min-w-0">
        <Label htmlFor={id}>{label}</Label>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

/** Skeleton handoff: shimmering rows shaped like a result list. The list that replaces them uses `reveal`. */
export function SkeletonList({ label, rows = 3 }: { label: string; rows?: number }) {
  return (
    <div role="status" className="divide-y divide-border rounded-2xl border border-border bg-surface">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} aria-hidden className="flex items-center gap-3 p-3">
          <span className="skeleton size-8 rounded-lg" />
          <span className="flex-1 space-y-1.5">
            <span className="skeleton block h-3.5 w-2/3 rounded" />
            <span className="skeleton block h-3 w-1/3 rounded" />
          </span>
        </div>
      ))}
    </div>
  );
}

export function Spinner({ className, label = 'Loading' }: { className?: string; label?: string }) {
  return (
    <span role="status" className={cn('inline-flex items-center gap-2 text-sm text-muted', className)}>
      <LoaderCircle className="size-4 animate-spin" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function Notice({ tone = 'info', title, children, className, action }: { tone?: 'info' | 'warning'; title?: string; children?: React.ReactNode; className?: string; action?: React.ReactNode }) {
  const Icon = tone === 'warning' ? TriangleAlert : Info;
  return (
    <div
      role={tone === 'warning' ? 'alert' : 'note'}
      className={cn(
        'flex gap-3 rounded-xl border p-3 text-sm',
        tone === 'warning' ? 'border-warning/30 bg-warning/8 text-fg' : 'border-border bg-surface-2 text-fg',
        className,
      )}
    >
      <Icon className={cn('mt-0.5 size-4 shrink-0', tone === 'warning' ? 'text-warning' : 'text-muted')} aria-hidden />
      <div className="min-w-0 flex-1 space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-muted">{children}</div>}
        {action}
      </div>
    </div>
  );
}

export function EmptyState({ emoji, title, children, action, className }: { emoji: string; title: string; children?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-10 text-center', className)}>
      <span className="text-4xl" aria-hidden>
        {emoji}
      </span>
      <p className="font-display text-lg font-semibold">{title}</p>
      {children && <div className="max-w-sm text-sm text-muted">{children}</div>}
      {action}
    </div>
  );
}

export function SectionTitle({ children, className, as: As = 'h2' }: { children: React.ReactNode; className?: string; as?: 'h2' | 'h3' }) {
  return <As className={cn('font-display text-lg font-semibold', className)}>{children}</As>;
}
