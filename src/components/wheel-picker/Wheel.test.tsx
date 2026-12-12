import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { motionValue } from 'motion/react';
import { segmentAtCenter } from '@/utils/picker';
import { Wheel } from './Wheel';
import { useWheelPicker, type WheelItem } from './useWheelPicker';

// Reduced motion keeps the spin short (0.25 s) so the test runs in real time.
const realMatchMedia = window.matchMedia;
beforeAll(() => {
  window.matchMedia = (query: string) =>
    ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
});
afterAll(() => {
  window.matchMedia = realMatchMedia;
});

let lastPicker: ReturnType<typeof useWheelPicker<WheelItem>> | null = null;

function Harness({ pool, onPicked }: { pool: WheelItem[]; onPicked: (w: WheelItem) => void }) {
  const picker = useWheelPicker(pool, { recentIds: [], allowRepeats: true, onPicked });
  lastPicker = picker;
  return (
    <>
      <Wheel
        label="Test wheel"
        segments={picker.segments}
        position={picker.position}
        spinning={picker.phase === 'spinning'}
        winnerId={picker.winner?.id}
        onSpin={(direction) => void picker.spin(direction)}
        announcement={picker.announcement}
      />
      <button type="button" onClick={() => void picker.spin()} disabled={picker.phase === 'spinning' || picker.poolSize === 0}>
        Pick
      </button>
      <output data-testid="center">{picker.segments[segmentAtCenter(picker.position.get(), picker.segments.length)]?.id}</output>
    </>
  );
}

const POOL: WheelItem[] = [
  { id: 'a', label: 'Idli' },
  { id: 'b', label: 'Dosa' },
  { id: 'c', label: 'Poha' },
  { id: 'a', label: 'Idli (duplicate)' },
];
const VEGAN: WheelItem[] = [
  { id: 'd', label: 'Chana Masala' },
  { id: 'e', label: 'Aloo Gobi' },
];
const drum = () => screen.getByRole('img', { name: /^Test wheel/ });
// A drag through these screen heights (px), then release.
const push = (...ys: number[]) => {
  fireEvent.pointerDown(drum(), { clientY: ys[0], pointerId: 1 });
  for (const y of ys.slice(1)) fireEvent.pointerMove(drum(), { clientY: y, pointerId: 1 });
  fireEvent.pointerUp(drum(), { clientY: ys.at(-1), pointerId: 1 });
};

describe('Wheel', () => {
  it('spins from the keyboard, stops with the winner in the centre row and announces it', async () => {
    const onPicked = vi.fn();
    render(<Harness pool={POOL} onPicked={onPicked} />);
    expect(screen.getByRole('img', { name: /Test wheel: 3 options/ })).toBeInTheDocument();

    screen.getByRole('button', { name: 'Pick' }).focus();
    await userEvent.keyboard('{Enter}');

    await waitFor(() => expect(onPicked).toHaveBeenCalledTimes(1), { timeout: 3000 });
    const winner = onPicked.mock.calls[0]![0] as WheelItem;
    expect(['a', 'b', 'c']).toContain(winner.id);
    expect(screen.getByText(`Picked ${winner.label}.`)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('center')).toHaveTextContent(winner.id));
  });

  it('spins when the drum is dragged', async () => {
    const onPicked = vi.fn();
    render(<Harness pool={POOL} onPicked={onPicked} />);
    push(200, 120);
    await waitFor(() => expect(onPicked).toHaveBeenCalledTimes(1), { timeout: 3000 });
  });

  it('reports which way the drum was pushed, so the spin keeps going that way', () => {
    const onSpin = vi.fn();
    render(<Wheel label="Test wheel" segments={POOL.slice(0, 3)} position={motionValue(0)} spinning={false} onSpin={onSpin} />);
    push(200, 120); // up
    push(120, 260); // down
    push(100, 160, 120); // down, then a final flick up: the flick wins
    push(200, 120, 122); // up, then a 2px wobble as the finger lifts: still up
    expect(onSpin.mock.calls).toEqual([[1], [-1], [1], [1]]);
  });

  it('lands below where it was let go after a push down', async () => {
    const onPicked = vi.fn();
    render(<Harness pool={POOL} onPicked={onPicked} />);
    push(140, 300); // 160px down: the drum is let go about 3.3 rows below 0
    await waitFor(() => expect(onPicked).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(lastPicker!.position.get()).toBeLessThanOrEqual(-4);
  });

  it('drops options that stopped matching while it was spinning', async () => {
    const onPicked = vi.fn();
    const { rerender } = render(<Harness pool={POOL} onPicked={onPicked} />);
    await userEvent.click(screen.getByRole('button', { name: 'Pick' }));
    rerender(<Harness pool={VEGAN} onPicked={onPicked} />); // filters changed mid-spin
    await waitFor(() => expect(onPicked).toHaveBeenCalledTimes(1), { timeout: 3000 });

    await userEvent.click(screen.getByRole('button', { name: 'Pick' }));
    await waitFor(() => expect(onPicked).toHaveBeenCalledTimes(2), { timeout: 3000 });
    expect(['d', 'e']).toContain((onPicked.mock.calls[1]![0] as WheelItem).id);
    expect(drum()).toHaveAccessibleName(/2 options shown — (Chana Masala, Aloo Gobi|Aloo Gobi, Chana Masala)$/);
  });

  it('shows an empty drum when nothing matches', () => {
    render(<Harness pool={[]} onPicked={() => {}} />);
    expect(drum()).toHaveAccessibleName('Test wheel: 0 options shown');
    expect(screen.getByRole('button', { name: 'Pick' })).toBeDisabled();
  });
});
