import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { animate, useMotionValue, useReducedMotion, type AnimationPlaybackControls } from 'motion/react';
import { buildSegments, pickWinner, targetPosition, withWinner } from '@/utils/picker';
import { playSpinStart, playTick, playWin, throwConfetti } from '@/utils/celebrate';
import { useStore } from '@/services/storage/store';

export interface WheelItem {
  id: string;
  label: string;
  emoji?: string;
}

export type WheelPhase = 'idle' | 'spinning' | 'done';

interface Options<T> {
  recentIds: readonly string[];
  allowRepeats: boolean;
  onPicked?: (winner: T) => void;
  /** Relative chance of each item (see pickWinner); used to favour what suits the moment. */
  weight?: (item: T) => number;
}

function uniqueById<T extends WheelItem>(items: readonly T[]): T[] {
  const seen = new Set<string>();
  return items.filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)));
}

// How many rows a spin rolls past before it slows into the winner, and how long it takes.
const SPIN_ROWS = 64;
const SPIN_SECONDS = 6.5;
// Speed curve: a fast start, then a long, slow crawl over the last few rows, so you're kept
// guessing which one it will stop on.
const SPIN_EASE = [0.1, 0.75, 0.04, 1] as const;

/**
 * Picker state machine. The winner is chosen from the full eligible pool *before* the animation
 * starts; the drum then rolls to land on it. The animation never decides the outcome.
 */
export function useWheelPicker<T extends WheelItem>(pool: readonly T[], { recentIds, allowRepeats, onPicked, weight }: Options<T>) {
  const position = useMotionValue(0);
  const reduceMotion = useReducedMotion() ?? false;
  const sound = useStore((s) => s.settings.sound);
  const items = useMemo(() => uniqueById(pool), [pool]);
  const signature = items.map((i) => i.id).join('|');

  const [segments, setSegments] = useState<T[]>(() => buildSegments(items));
  const [phase, setPhase] = useState<WheelPhase>('idle');
  const [winner, setWinner] = useState<T | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const controls = useRef<AnimationPlaybackControls | null>(null);
  const spinning = useRef(false);
  const latest = useRef({ recentIds, allowRepeats, onPicked, items, signature, sound, weight });
  latest.current = { recentIds, allowRepeats, onPicked, items, signature, sound, weight };
  // The pool the drawn segments came from; null after a spin over a custom pool.
  const drawnFrom = useRef<string | null>(signature);

  // Redraw when the eligible pool changes (filters edited), unless mid-spin.
  useEffect(() => {
    if (spinning.current) return;
    drawnFrom.current = signature;
    setSegments(buildSegments(latest.current.items));
  }, [signature]);

  useEffect(() => () => controls.current?.stop(), []);

  const spin = useCallback(
    async (poolOverride?: readonly T[]): Promise<T | null> => {
      if (spinning.current) return null;
      const from = poolOverride ? uniqueById(poolOverride) : latest.current.items;
      const pick = pickWinner(from, { recentIds: latest.current.recentIds, allowRepeats: latest.current.allowRepeats, weight: latest.current.weight });
      if (!pick) {
        setAnnouncement('Nothing to pick from. Try changing your filters.');
        return null;
      }
      spinning.current = true;
      // Filters changed during the last spin, or that spin used a custom pool: draw afresh.
      const redraw = poolOverride !== undefined || drawnFrom.current !== latest.current.signature;
      const base = redraw ? buildSegments(from) : segments;
      drawnFrom.current = poolOverride ? null : latest.current.signature;
      const segs = withWinner(base, pick);
      setSegments(segs);
      setWinner(null);
      setPhase('spinning');
      setAnnouncement('Spinning…');

      const index = segs.findIndex((s) => s.id === pick.id);
      const target = targetPosition(position.get(), index, segs.length, reduceMotion ? 0 : SPIN_ROWS);
      // Sound: a whoosh to start, then a tick every time a new row reaches the centre.
      let row = Math.round(position.get());
      const stopTicks = latest.current.sound
        ? position.on('change', (v) => {
            if (Math.round(v) !== row) {
              row = Math.round(v);
              playTick();
            }
          })
        : undefined;
      if (latest.current.sound) playSpinStart();
      controls.current = animate(position, target, reduceMotion ? { duration: 0.25, ease: 'easeOut' } : { duration: SPIN_SECONDS, ease: [...SPIN_EASE] });
      try {
        await controls.current;
      } finally {
        spinning.current = false;
        stopTicks?.();
      }
      // The win moment: a jingle and confetti, like landing a prize.
      if (latest.current.sound) playWin();
      void throwConfetti().catch(() => {}); // confetti is a bonus; never let it break a pick
      setWinner(pick);
      setPhase('done');
      setAnnouncement(`Picked ${pick.label}.`);
      latest.current.onPicked?.(pick);
      return pick;
    },
    [position, reduceMotion, segments],
  );

  const reset = useCallback(() => {
    setWinner(null);
    setPhase('idle');
  }, []);

  return { position, segments, phase, winner, spin, reset, announcement, reduceMotion, poolSize: items.length };
}
