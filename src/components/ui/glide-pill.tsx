import { useEffect, useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';
import { cn } from '@/utils/cn';

interface GlidePillProps {
  /** The positioned element the pill sits in; the active item is found inside it. */
  container: RefObject<HTMLElement | null>;
  /** Matches the active item, e.g. `[data-state=active]`. */
  selector: string;
  /** Changes whenever the active item does (tab value, path). */
  activeKey: string;
  className?: string;
}

interface Edges {
  left: number;
  right: number;
  dir: 'left' | 'right';
}

/**
 * Tab pill glide: one marker that slides to the active item. Its front edge moves first and the
 * back catches up (the two edge timings are in index.css, `.glide-pill`).
 */
export function GlidePill({ container, selector, activeKey, className }: GlidePillProps) {
  const [edges, setEdges] = useState<Edges | null>(null);
  const [ready, setReady] = useState(false);

  // An effect, not a layout effect: the container's ref (a parent's) isn't attached yet when a child's layout effects run.
  useEffect(() => {
    const box = container.current;
    if (!box) return;
    const measure = () => {
      const el = box.querySelector<HTMLElement>(selector);
      if (!el) {
        setEdges(null);
        return;
      }
      const b = box.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const left = r.left - b.left + box.scrollLeft;
      setEdges((prev) => ({ left, right: left + r.width, dir: prev && left < prev.left ? 'left' : 'right' }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => {
      observer.disconnect();
    };
  }, [container, selector, activeKey]);

  // Place it once without sliding, then let it glide.
  useLayoutEffect(() => {
    if (!edges || ready) return;
    const frame = requestAnimationFrame(() => setReady(true));
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [edges, ready]);

  return (
    <span
      aria-hidden
      data-dir={edges?.dir}
      data-ready={ready || undefined}
      className={cn('glide-pill pointer-events-none absolute', !edges && 'opacity-0', className)}
      style={edges ? ({ '--glide-l': `${edges.left}px`, '--glide-r': `${edges.right}px` } as CSSProperties) : undefined}
    />
  );
}
