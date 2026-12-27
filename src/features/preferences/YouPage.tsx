import { useRef } from 'react';
import { useSearchParams } from 'react-router';
import { Tabs } from 'radix-ui';
import { useStore } from '@/services/storage/store';
import { ErrorBoundary } from '@/components/shared/Errors';
import { GlidePill } from '@/components/ui/glide-pill';
import { SavedTab } from './SavedTab';
import { HistoryTab, ShoppingTab } from './ListsTab';
import { PreferencesTab } from './PreferencesTab';
import { SettingsTab } from './SettingsTab';

const TABS = [
  { id: 'saved', label: 'Saved', Component: SavedTab },
  { id: 'lists', label: 'Lists', Component: ShoppingTab },
  { id: 'history', label: 'History', Component: HistoryTab },
  { id: 'preferences', label: 'Preferences', Component: PreferencesTab },
  { id: 'settings', label: 'Settings', Component: SettingsTab },
] as const;

export default function YouPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab')! : 'saved';
  const shoppingCount = useStore((s) => s.shopping.filter((i) => !i.checked).length);
  const list = useRef<HTMLDivElement>(null);

  return (
    <div className="w-full max-w-4xl px-4 pt-5 md:px-8 md:pt-8">
      <title>You · Sparkie</title>
      <h1 className="text-3xl font-bold md:text-4xl">You</h1>
      <p className="mt-1 text-muted">Favourites, lists, history and preferences — saved on this device.</p>
      <Tabs.Root value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true, preventScrollReset: true })} className="mt-5">
        <Tabs.List ref={list} aria-label="Your stuff" className="scrollbar-none relative -mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-border px-4 md:mx-0 md:px-0">
          {TABS.map((t) => (
            <Tabs.Trigger
              key={t.id}
              value={t.id}
              className="relative shrink-0 px-2 py-2.5 focus-visible:-outline-offset-2 text-sm sm:px-3 font-medium text-muted transition-colors hover:text-fg data-[state=active]:text-fg"
            >
              <span data-glide className="inline-flex items-center">
                {t.label}
                {t.id === 'lists' && shoppingCount > 0 && <span className="ml-1.5 rounded-full bg-accent-soft px-1.5 text-xs text-accent-soft-fg">{shoppingCount}</span>}
              </span>
            </Tabs.Trigger>
          ))}
          <GlidePill stretch container={list} selector="[data-state=active] > [data-glide]" activeKey={tab} className="bottom-0 h-0.5 rounded-full bg-accent" />
        </Tabs.List>
        {TABS.map(({ id, Component }) => (
          <Tabs.Content key={id} value={id} className="rounded-2xl focus-visible:-outline-offset-2">
            <ErrorBoundary label={id}>
              <Component />
            </ErrorBoundary>
          </Tabs.Content>
        ))}
      </Tabs.Root>
    </div>
  );
}
