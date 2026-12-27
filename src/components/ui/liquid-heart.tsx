import { useEffect, useId, useRef } from 'react';
import { cn } from '@/utils/cn';

// lucide's heart, so it matches the other icons.
const HEART = 'M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5';
// The liquid: wider than the heart, so it can tilt without showing its ends. Its surface sits above the heart's top.
const LIQUID = 'M-12 2 Q-9 1 -6 2 T0 2 T6 2 T12 2 T18 2 T24 2 T30 2 T36 2 V26 H-12 Z';
const EMPTY = 'translate(0px, 20px)';
const SLOSH_MS = 900;
const DRAIN_MS = 300;

/** Liquid heart: on save it fills like a glass, sloshes, then settles. */
export function LiquidHeart({ filled, className }: { filled: boolean; className?: string }) {
  const clip = useId();
  const liquid = useRef<SVGGElement>(null);
  const was = useRef(filled);

  useEffect(() => {
    if (was.current === filled) return;
    was.current = filled;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    liquid.current?.animate(
      filled
        ? [
            { transform: `${EMPTY} rotate(0deg)` },
            { transform: 'translate(-2px, 0px) rotate(-14deg)', offset: 0.4 },
            { transform: 'translate(1.5px, 0px) rotate(9deg)', offset: 0.62 },
            { transform: 'translate(-0.5px, 0px) rotate(-4deg)', offset: 0.8 },
            { transform: 'translate(0px, 0px) rotate(0deg)' },
          ]
        : [{ transform: 'translate(0px, 0px)' }, { transform: EMPTY }],
      { duration: filled ? SLOSH_MS : DRAIN_MS, easing: 'ease-out' },
    );
  }, [filled]);

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={cn('lucide', className)}>
      <clipPath id={clip}>
        <path d={HEART} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <g ref={liquid} style={{ transform: filled ? 'none' : EMPTY, transformBox: 'view-box', transformOrigin: '12px 14px' }}>
          <path d={LIQUID} fill="currentColor" stroke="none" />
        </g>
      </g>
      <path d={HEART} />
    </svg>
  );
}
