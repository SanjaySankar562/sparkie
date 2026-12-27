import { Suspense, lazy, useRef } from 'react';
import { NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { ChefHat, Clapperboard, Download, Moon, Search, ShoppingBag, Sun, UserRound, WifiOff, type LucideIcon } from 'lucide-react';
import { useOnline } from '@/hooks/useOnline';
import { useInstallPrompt, useIsDark } from '@/hooks/useAppChrome';
import { useStore } from '@/services/storage/store';
import { Spinner } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { UpdatePrompt } from '@/components/shared/UpdatePrompt';
import { GlidePill } from '@/components/ui/glide-pill';
import { cn } from '@/utils/cn';

// Loaded after the page, so the chat adds nothing to the first load.
const ChatBubble = lazy(() => import('@/features/chat/ChatBubble'));

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const NAV: NavItem[] = [
  { to: '/cook', label: 'Cook', icon: ChefHat },
  { to: '/order', label: 'Order', icon: ShoppingBag },
  { to: '/watch', label: 'Watch', icon: Clapperboard },
  { to: '/you', label: 'You', icon: UserRound },
];

function Logo({ className }: { className?: string }) {
  return <img src="/logo.svg" alt="" width={32} height={32} className={cn('size-8 rounded-xl', className)} />;
}

function ThemeToggle() {
  const theme = useStore((s) => s.settings.theme);
  const setSettings = useStore((s) => s.setSettings);
  const isDark = useIsDark();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={theme === 'system' ? 'Theme: following your device' : `Theme: ${theme}`}
      onClick={() => setSettings({ theme: isDark ? 'light' : 'dark' })}
    >
      {isDark ? <Sun /> : <Moon />}
    </Button>
  );
}

function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <div role="status" className="flex items-center justify-center gap-2 bg-fg px-4 py-2 text-center text-xs font-medium text-bg">
      <WifiOff className="size-3.5" aria-hidden />
      You’re offline — recipes, saved lists and favourites still work. Photos, movies and restaurants need a connection.
    </div>
  );
}

export function AppShell() {
  const { pathname } = useLocation();
  const section = pathname.split('/')[1] || 'cook';
  const accent = ['cook', 'order', 'watch', 'you'].includes(section) ? section : 'cook';
  const { canInstall, install } = useInstallPrompt();
  const current = NAV.find((n) => pathname.startsWith(n.to));
  const bottomNav = useRef<HTMLElement>(null);

  return (
    <div data-accent={accent} className="min-h-dvh md:grid md:grid-cols-[15rem_1fr] lg:grid-cols-[16.5rem_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-border bg-surface/60 px-4 py-5 md:flex">
        <NavLink to="/cook" className="mb-8 flex items-center gap-2.5 px-2">
          <Logo />
          <span className="font-display text-xl font-bold tracking-tight">Sparkie</span>
        </NavLink>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive ? 'bg-accent-soft text-accent-soft-fg' : 'text-muted hover:bg-surface-2 hover:text-fg',
                )
              }
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </NavLink>
          ))}
          <NavLink
            to="/search"
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive ? 'bg-accent-soft text-accent-soft-fg' : 'text-muted hover:bg-surface-2 hover:text-fg',
              )
            }
          >
            <Search className="size-5" aria-hidden />
            Search
          </NavLink>
        </nav>
        <div className="mt-auto space-y-2">
          {canInstall && (
            <Button variant="outline" className="w-full" onClick={install}>
              <Download /> Install app
            </Button>
          )}
          <div className="flex items-center justify-between px-1">
            <span className="text-xs text-subtle">Decide in one spin.</span>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        {/* Mobile header */}
        <header className="pt-safe sticky top-0 z-30 border-b border-border bg-bg/85 backdrop-blur-md md:hidden">
          <div className="flex h-14 items-center gap-2.5 px-4">
            <Logo className="size-7 rounded-lg" />
            <span className="font-display text-lg font-bold tracking-tight">{current?.label === 'You' ? 'You' : 'Sparkie'}</span>
            <div className="ml-auto flex items-center">
              {canInstall && (
                <Button variant="ghost" size="icon" aria-label="Install app" onClick={install}>
                  <Download />
                </Button>
              )}
              <Button variant="ghost" size="icon" asChild className={cn(section !== 'search' && '[view-transition-name:search-field]')}>
                <NavLink to="/search" aria-label="Search" viewTransition>
                  <Search className={cn(section !== 'search' && '[view-transition-name:search-icon]')} />
                </NavLink>
              </Button>
              <ThemeToggle />
            </div>
          </div>
        </header>

        <OfflineBanner />
        <UpdatePrompt />
        <ScrollRestoration />

        {/* Bottom padding clears the tab bar and the floating chat button, so it never covers the last lines. */}
        <main id="main" className="flex-1 pb-40 md:pb-24">
          <Suspense
            fallback={
              <div className="grid min-h-[50dvh] place-items-center">
                <Spinner label="Loading page" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav ref={bottomNav} aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/92 backdrop-blur-md md:hidden">
        <GlidePill container={bottomNav} selector="[aria-current=page] [data-glide]" activeKey={pathname} className="top-2.5 h-7 rounded-full bg-accent-soft" />
        <ul className="grid grid-cols-4">
          {NAV.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  cn('flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors', isActive ? 'text-accent' : 'text-muted')
                }
              >
                <span data-glide className="relative grid h-7 w-12 place-items-center rounded-full">
                  <Icon className="size-5" aria-hidden />
                </span>
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <Suspense fallback={null}>
        <ChatBubble />
      </Suspense>
    </div>
  );
}
