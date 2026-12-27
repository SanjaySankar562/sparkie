import { useRef, useState, type ReactNode } from 'react';
import { animate, motion, useMotionValueEvent, useTransform, type MotionValue } from 'motion/react';
import { cn } from '@/utils/cn';
import { segmentAtCenter } from '@/utils/picker';
import type { WheelItem } from './useWheelPicker';

const ROW = 48; // px per row
const STEP = 20; // degrees between neighbouring rows on the drum
const RADIUS = ROW / ((STEP * Math.PI) / 180); // drum radius at which rows sit edge to edge
const SLOTS = 4; // rows drawn above and below the centre
const TURN_PX = 4; // px of movement needed to change the spin's direction; a finger's wobble as it lifts is smaller
const FADE = 'linear-gradient(transparent, #000 25%, #000 75%, transparent)';

interface WheelProps {
  segments: readonly WheelItem[];
  /** Drum position in rows, driven by `useWheelPicker`. */
  position: MotionValue<number>;
  spinning: boolean;
  winnerId?: string | null;
  /** Called after a push: 1 if the drum was pushed up, -1 if down. */
  onSpin: (direction: 1 | -1) => void;
  /** Accessible name, e.g. "Dish wheel". */
  label: string;
  /** Read out by screen readers (spin started, result). */
  announcement?: string;
  disabled?: boolean;
  className?: string;
}

/** Where a row sits on the drum and how faded it is, for its distance from the centre (in rows). */
const rowTransform = (offset: number) => {
  const rad = (offset * STEP * Math.PI) / 180;
  return `translate3d(0, ${RADIUS * Math.sin(rad)}px, ${RADIUS * (Math.cos(rad) - 1)}px) rotateX(${-offset * STEP}deg)`;
};
const rowOpacity = (offset: number) => Math.max(0, Math.cos((offset * STEP * Math.PI) / 180) * (1 - 0.45 * Math.min(1, Math.abs(offset))));

/** One row. It follows the drum straight from the motion value, so a spin doesn't re-render React every frame. */
function DrumRow({ row, position, className, children }: { row: number; position: MotionValue<number>; className: string; children: ReactNode }) {
  const transform = useTransform(position, (p) => rowTransform(row - p));
  const opacity = useTransform(position, (p) => rowOpacity(row - p));
  return (
    <motion.div className={className} style={{ height: ROW, marginTop: -ROW / 2, transform, opacity }}>
      {children}
    </motion.div>
  );
}

/**
 * A vertical drum, like a phone's time picker: the options roll past a highlighted centre row,
 * slow down and stop on the winner. Dragging it up or down also spins it. The page's own
 * "Pick" button is the keyboard and screen-reader way to spin.
 */
export function Wheel({ segments, position, spinning, winnerId, onSpin, label, announcement, disabled, className }: WheelProps) {
  const count = segments.length;
  // React only hears when a new row reaches the centre (about 64 times a spin); the rows move on their own.
  const [center, setCenter] = useState(() => Math.round(position.get()));
  useMotionValueEvent(position, 'change', (v) => setCenter(Math.round(v)));
  const drag = useRef<{ startY: number; startPos: number; moved: number; lastY: number; dir: 1 | -1 } | null>(null);
  const interactive = !spinning && !disabled && count > 0;

  const onPointerDown = (e: React.PointerEvent) => {
    if (!interactive) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { startY: e.clientY, startPos: position.get(), moved: 0, lastY: e.clientY, dir: 1 };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dy = e.clientY - d.startY;
    d.moved = Math.max(d.moved, Math.abs(dy));
    // The latest movement decides the spin's direction, so a final flick wins over the drag before it.
    const step = e.clientY - d.lastY;
    if (Math.abs(step) >= TURN_PX) {
      d.dir = step < 0 ? 1 : -1;
      d.lastY = e.clientY;
    }
    position.set(d.startPos - dy / ROW); // dragging up rolls the rows up
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.moved > ROW / 2) onSpin(d.dir); // keep rolling the way it was pushed
    else animate(position, Math.round(position.get()), { duration: 0.2, ease: 'easeOut' }); // settle on a row
  };

  const landed = !spinning && count > 0 && winnerId === segments[segmentAtCenter(center, count)]!.id;

  return (
    <div className={cn('relative mx-auto w-full max-w-[26rem]', className)}>
      <div
        role="img"
        aria-label={`${label}: ${count} option${count === 1 ? '' : 's'} shown${count ? ` — ${segments.map((s) => s.label).join(', ')}` : ''}`}
        className={cn(
          'relative touch-none overflow-hidden rounded-3xl bg-surface shadow-pop select-none',
          interactive && 'cursor-grab active:cursor-grabbing',
        )}
        style={{ height: ROW * 5.75 }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {/* The centre row's highlight bar. */}
        <div
          aria-hidden
          className={cn(
            'absolute inset-x-3 top-1/2 -translate-y-1/2 rounded-2xl bg-surface-3/70 transition-[background-color,box-shadow] duration-300',
            landed && 'bg-accent-soft ring-2 ring-accent',
          )}
          style={{ height: ROW }}
        />
        <div aria-hidden className="absolute inset-0" style={{ perspective: 900, maskImage: FADE, WebkitMaskImage: FADE }}>
          {count === 0 ? (
            <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-muted">Nothing matches</p>
          ) : (
            Array.from({ length: SLOTS * 2 + 1 }, (_, i) => {
              const row = center - SLOTS + i;
              const item = segments[((row % count) + count) % count]!;
              const isCenter = row === center;
              return (
                <DrumRow
                  key={row}
                  row={row}
                  position={position}
                  className={cn(
                    'absolute inset-x-6 top-1/2 flex items-center justify-center gap-2 font-display text-lg font-semibold md:text-xl',
                    isCenter && landed ? 'text-accent-soft-fg' : 'text-fg',
                  )}
                >
                  {item.emoji && <span>{item.emoji}</span>}
                  <span className="truncate">{item.label}</span>
                </DrumRow>
              );
            })
          )}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
