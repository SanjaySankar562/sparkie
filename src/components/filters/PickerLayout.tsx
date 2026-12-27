import { useState, type ReactNode } from 'react';
import { BookmarkCheck, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { useMediaQuery } from '@/hooks/useAppChrome';
import { cn } from '@/utils/cn';

interface PickerLayoutProps {
  title: string;
  subtitle: string;
  filters: ReactNode;
  filterCount: number;
  /** Short labels of active filters, shown as a summary on small screens. */
  filterSummary: string[];
  onReset: () => void;
  onSaveDefaults: () => void;
  /** Mode switches or notices shown above the wheel. */
  above?: ReactNode;
  wheel: ReactNode;
  /** Result panel (or a placeholder before the first spin). */
  result: ReactNode;
}

function FilterActions({ onReset, onSaveDefaults }: Pick<PickerLayoutProps, 'onReset' | 'onSaveDefaults'>) {
  return (
    <div className="flex gap-2">
      <Button variant="ghost" size="sm" onClick={onReset}>
        <RotateCcw /> Reset
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          onSaveDefaults();
          toast.success('Saved as your default filters');
        }}
      >
        <BookmarkCheck /> Save as default
      </Button>
    </div>
  );
}

export function PickerLayout({ title, subtitle, filters, filterCount, filterSummary, onReset, onSaveDefaults, above, wheel, result }: PickerLayoutProps) {
  const wide = useMediaQuery('(min-width: 1280px)');
  const [open, setOpen] = useState(false);

  return (
    <div className="w-full max-w-[90rem] xl:grid xl:grid-cols-[21rem_1fr] xl:gap-8 xl:px-8 xl:pt-8">
      {wide && (
        <aside aria-label="Filters" className="sticky top-6 flex max-h-[calc(100dvh-3rem)] flex-col self-start rounded-3xl border border-border bg-surface shadow-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="font-display text-lg font-semibold">
              Filters {filterCount > 0 && <span className="ml-1 rounded-full bg-accent-soft px-2 py-0.5 text-sm text-accent-soft-fg">{filterCount}</span>}
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto px-5">{filters}</div>
          <div className="border-t border-border px-5 py-3">
            <FilterActions onReset={onReset} onSaveDefaults={onSaveDefaults} />
          </div>
        </aside>
      )}

      <div className="min-w-0 px-4 pt-5 md:px-8 md:pt-8 xl:px-0 xl:pt-0">
        <title>{`${title} · Sparkie`}</title>
        <header className="mb-4">
          <h1 className="text-3xl font-bold md:text-4xl">{title}</h1>
          <p className="mt-1 text-muted">{subtitle}</p>
        </header>

        {!wide && (
          <div className="mb-4 flex items-center gap-2">
            <Button variant="outline" onClick={() => setOpen(true)} className="shrink-0" aria-haspopup="dialog">
              <SlidersHorizontal /> Filters
              {filterCount > 0 && <span className="rounded-full bg-accent px-1.5 text-xs text-accent-fg">{filterCount}</span>}
            </Button>
            <div className="scrollbar-none flex min-w-0 gap-1.5 overflow-x-auto">
              {filterSummary.length === 0 ? (
                <span className="text-sm text-muted">Everything’s in the mix</span>
              ) : (
                filterSummary.map((s) => (
                  <span key={s} className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium text-muted">
                    {s}
                  </span>
                ))
              )}
            </div>
          </div>
        )}

        {above}

        <div className={cn('grid gap-8 2xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] 2xl:items-start')}>
          <section aria-label="Wheel" className="flex flex-col items-center gap-4 2xl:sticky 2xl:top-6">
            {wheel}
          </section>
          <section aria-label="Result" className="min-w-0">
            {result}
          </section>
        </div>
      </div>

      {!wide && (
        <Sheet open={open} onOpenChange={setOpen} title="Filters" description="Only dishes that match will go on the wheel." footer={
          <div className="flex items-center justify-between gap-2">
            <FilterActions onReset={onReset} onSaveDefaults={onSaveDefaults} />
            <Button onClick={() => setOpen(false)}>Done</Button>
          </div>
        }>
          {filters}
        </Sheet>
      )}
    </div>
  );
}
