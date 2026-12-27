import { useEffect, useRef, type ReactNode } from 'react';
import { motion, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { buttonVariants } from '@/components/ui/button';
import { useMediaQuery } from '@/hooks/useAppChrome';
import { cn } from '@/utils/cn';
import { SPIN_EASE, SPIN_SECONDS } from './useWheelPicker';

// Magnetic: how far the button leans towards the cursor, and how much further its label goes.
const PULL_X = 8;
const PULL_Y = 5;
const LABEL_EXTRA = 0.6;
const SPRING = { stiffness: 260, damping: 18, mass: 0.6 };
// Button to progress: the bar is the button squashed to this share of its height.
const BAR = 0.14;
const LAND_MS = 320;

interface PickButtonProps {
  onClick: () => void;
  /** While true the button becomes a bar that fills as the wheel slows. */
  spinning: boolean;
  disabled?: boolean;
  children: ReactNode;
}

/** The big Pick button under each wheel. */
export function PickButton({ onClick, spinning, disabled, children }: PickButtonProps) {
  const reduce = useReducedMotion() ?? false;
  const magnetic = useMediaQuery('(hover: hover) and (pointer: fine)') && !reduce;
  const x = useSpring(0, SPRING);
  const y = useSpring(0, SPRING);
  const labelX = useTransform(x, (v) => v * LABEL_EXTRA);
  const labelY = useTransform(y, (v) => v * LABEL_EXTRA);
  const bar = spinning && !reduce;
  const fill = useRef<HTMLSpanElement>(null);
  const was = useRef(bar);

  // The fill tracks the drum: same length and slow-down. When it lands, the full bar grows back into the button.
  useEffect(() => {
    if (was.current === bar) return;
    was.current = bar;
    const thin = (w: number) => `scaleX(${w}) scaleY(${BAR})`;
    fill.current?.animate(
      bar
        ? [{ transform: thin(0), opacity: 1 }, { transform: thin(1), opacity: 1 }]
        : [{ transform: thin(1), opacity: 1 }, { transform: 'none', opacity: 0 }],
      bar ? { duration: SPIN_SECONDS * 1000, easing: `cubic-bezier(${SPIN_EASE.join(',')})`, fill: 'forwards' } : { duration: LAND_MS, easing: 'ease-out', fill: 'forwards' },
    );
  }, [bar]);

  return (
    <motion.div
      className="w-full max-w-[26rem]"
      style={{ x, y }}
      onPointerMove={(e) => {
        if (!magnetic || spinning) return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set(((e.clientX - r.left) / r.width - 0.5) * 2 * PULL_X);
        y.set(((e.clientY - r.top) / r.height - 0.5) * 2 * PULL_Y);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      <button
        type="button"
        onClick={() => {
          if (!spinning) onClick();
        }}
        disabled={disabled && !spinning}
        aria-disabled={spinning || undefined}
        data-bar={bar || undefined}
        className={cn(buttonVariants({ variant: 'ghost', size: 'xl' }), 'pick-button group relative isolate w-full text-accent-fg hover:bg-transparent', spinning && 'cursor-progress')}
      >
        <span aria-hidden className="pick-button-bg absolute inset-0 -z-10 rounded-[inherit] bg-accent shadow-accent group-hover:bg-accent-strong" />
        <span ref={fill} aria-hidden className="absolute inset-0 -z-10 origin-left rounded-[inherit] bg-accent opacity-0" />
        <motion.span className="pick-button-label inline-flex items-center gap-2" style={{ x: labelX, y: labelY }}>
          {spinning ? 'Spinning…' : children}
        </motion.span>
      </button>
    </motion.div>
  );
}
