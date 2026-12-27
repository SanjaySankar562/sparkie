import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { HOLD_MS, HoldButton } from './hold-button';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function setup() {
  const onConfirm = vi.fn();
  render(
    <HoldButton onConfirm={onConfirm} confirmText="Erase everything?">
      Hold to reset
    </HoldButton>,
  );
  return { onConfirm, button: screen.getByRole('button', { name: 'Hold to reset' }) };
}

describe('HoldButton', () => {
  it('confirms once after a full hold, and a click after the hold does nothing more', () => {
    vi.useFakeTimers();
    const ask = vi.spyOn(window, 'confirm');
    const { onConfirm, button } = setup();
    fireEvent.pointerDown(button, { button: 0 });
    act(() => vi.advanceTimersByTime(HOLD_MS));
    fireEvent.pointerUp(button);
    fireEvent.click(button);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(ask).not.toHaveBeenCalled();
  });

  it('drains back without confirming when let go early', () => {
    vi.useFakeTimers();
    const { onConfirm, button } = setup();
    fireEvent.pointerDown(button, { button: 0 });
    act(() => vi.advanceTimersByTime(HOLD_MS - 100));
    fireEvent.pointerUp(button);
    fireEvent.click(button);
    act(() => vi.advanceTimersByTime(HOLD_MS));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('works by holding Space, too', () => {
    vi.useFakeTimers();
    const { onConfirm, button } = setup();
    fireEvent.keyDown(button, { key: ' ' });
    act(() => vi.advanceTimersByTime(HOLD_MS));
    fireEvent.keyUp(button, { key: ' ' });
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('asks in a dialog when clicked without a hold (screen readers)', () => {
    const ask = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    const { onConfirm, button } = setup();
    fireEvent.click(button);
    expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.click(button);
    expect(ask).toHaveBeenCalledWith('Erase everything?');
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
