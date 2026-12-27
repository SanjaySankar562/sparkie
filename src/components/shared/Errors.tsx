import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Link, isRouteErrorResponse, useRouteError } from 'react-router';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/primitives';

/** Catches render errors in one part of the page so the rest keeps working. */
export class ErrorBoundary extends Component<{ children: ReactNode; label?: string }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Sparkie error boundary:', error, info.componentStack);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <EmptyState
        emoji="🫠"
        title={`Something went wrong${this.props.label ? ` in ${this.props.label}` : ''}`}
        action={
          <Button variant="outline" onClick={() => this.setState({ error: null })}>
            <RotateCcw /> Try again
          </Button>
        }
      >
        Your saved data is safe. Try again, or reload the app.
      </EmptyState>
    );
  }
}

/** Route-level error page (also handles failed lazy chunk loads: offline, or code from before an update). */
export function RouteError() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  const chunk = error instanceof Error && /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(error.message);
  // Online, a page's code fails to load only when this tab predates an update.
  const updated = chunk && navigator.onLine;
  return (
    <div className="mx-auto max-w-lg px-4 pt-16 pb-6 md:px-8">
      <title>{`${notFound ? 'Page not found' : updated ? 'Sparkie was updated' : 'Something went wrong'} · Sparkie`}</title>
      <EmptyState
        emoji={notFound ? '🧭' : updated ? '✨' : chunk ? '📡' : '🫠'}
        title={notFound ? 'Page not found' : updated ? 'Sparkie was updated' : chunk ? 'This page isn’t available offline yet' : 'Something went wrong'}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={() => window.location.reload()}>
              <RotateCcw /> Reload
            </Button>
            <Button asChild>
              <Link to="/cook">Go home</Link>
            </Button>
          </div>
        }
      >
        {updated
          ? 'Reload to get the new version. Your saved favourites and lists are safe.'
          : chunk
            ? 'Reconnect once and it will be cached for next time.'
            : 'Your saved favourites and lists are safe.'}
      </EmptyState>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-4 pt-16 pb-6 md:px-8">
      <title>Page not found · Sparkie</title>
      <EmptyState
        emoji="🧭"
        title="Page not found"
        action={
          <Button asChild>
            <Link to="/cook">Go home</Link>
          </Button>
        }
      >
        That link doesn’t lead anywhere in Sparkie.
      </EmptyState>
    </div>
  );
}
