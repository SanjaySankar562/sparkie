import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { cn } from '@/utils/cn';

interface GlidePillProps {
  /** The positioned element the pill sits in; the active item is found inside it. */
  container: RefObject<HTMLElement | null>;
  /** Matches the active item, e.g. `[data-state=active]`. */
  selector: string;
  /** Changes whenever the active item does (tab value, path). */
  activeKey: string;
  /**
   * Glide by moving and stretching only (cheapest to animate). Only for thin markers such as an
   * underline: stretching would squash a rounded pill's ends.
   */
  stretch?: boolean;
  className?: string;
}

interface Edges {
  left: number;
  right: number;
  dir: 'left' | 'right';
}

// Stretch mode: the front edge arrives in LEAD_MS, the back edge in TRAIL_MS (as in .glide-pill).
const LEAD_MS = 220;
const TRAIL_MS = 440;
const BASE_PX = 100; // the marker's real width; scaleX stretches it to the tab's
const FRAMES = 12;
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const stretchTransform = (left: number, right: number) => `translateX(${left}px) scaleX(${(right - left) / BASE_PX})`;

/** Keyframes for a stretch glide: each edge on its own timing, sampled into one transform. */
export function stretchFrames(from: Pick<Edges, 'left' | 'right'>, to: Pick<Edges, 'left' | 'right'>): Keyframe[] {
  const rightward = to.left >= from.left;
  return Array.from({ length: FRAMES + 1 }, (_, i) => {
    const t = i / FRAMES;
    const lead = easeOut(Math.min(1, (t * TRAIL_MS) / LEAD_MS));
    const trail = easeOut(t);
    const left = from.left + (to.left - from.left) * (rightward ? trail : lead);
    const right = from.right + (to.right - from.right) * (rightward ? lead : trail);
    return { transform: stretchTransform(left, right) };
  });
}

/**
 * Tab pill glide: one marker that slides to the active item. Its front edge moves first and the
 * back catches up (the two edge timings are in index.css, `.glide-pill`).
 */
export function GlidePill({ container, selector, activeKey, stretch, className }: GlidePillProps) {
  const [edges, setEdges] = useState<Edges | null>(null);
  const [ready, setReady] = useState(false);
  const marker = useRef<HTMLSpanElement>(null);
  const shown = useRef<Edges | null>(null);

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

  // Stretch mode animates from where the marker was to where it is now.
  useLayoutEffect(() => {
    const from = shown.current;
    shown.current = edges;
    if (!stretch || !edges || !from || !ready) return;
    if (from.left === edges.left && from.right === edges.right) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    marker.current?.animate(stretchFrames(from, edges), { duration: TRAIL_MS });
  }, [stretch, edges, ready]);

  if (stretch) {
    return (
      <span
        ref={marker}
        aria-hidden
        className={cn('pointer-events-none absolute left-0 origin-left', !edges && 'opacity-0', className)}
        style={{ width: BASE_PX, transform: edges ? stretchTransform(edges.left, edges.right) : undefined }}
      />
    );
  }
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
