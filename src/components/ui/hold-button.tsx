import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { cn } from '@/utils/cn';

export const HOLD_MS = 1200;
const DRAIN_MS = 350;

interface HoldButtonProps extends Omit<ButtonProps, 'onClick' | 'children'> {
  /** Runs once the button has been held for HOLD_MS. */
  onConfirm: () => void;
  children: ReactNode;
  /** Asked in a dialog when the button is pressed without a hold (screen readers and switch access click, they can't hold). */
  confirmText: string;
}

/** A button for things that can't be undone: hold it to fill it; let go early and it drains back. */
export function HoldButton({ onConfirm, children, confirmText, variant = 'danger', className, disabled, ...props }: HoldButtonProps) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  // A press that started with a pointer or key, so the click that follows it isn't a bare click.
  const pressed = useRef(false);
  const latest = useRef(onConfirm);
  latest.current = onConfirm;

  const stop = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setHolding(false);
  };
  const start = () => {
    if (timer.current !== undefined || disabled) return;
    pressed.current = true;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setHolding(false);
      latest.current();
    }, HOLD_MS);
  };
  useEffect(() => {
    return () => {
      window.clearTimeout(timer.current);
    };
  }, []);

  const isKey = (key: string) => key === ' ' || key === 'Enter';
  return (
    <Button
      {...props}
      variant={variant}
      disabled={disabled}
      className={cn('relative isolate overflow-hidden select-none [-webkit-touch-callout:none]', className)}
      onPointerDown={(e) => {
        if (e.button === 0) start();
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onBlur={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (!isKey(e.key)) return;
        e.preventDefault(); // no click: the hold decides
        if (!e.repeat) start();
      }}
      onKeyUp={(e) => {
        if (!isKey(e.key)) return;
        e.preventDefault();
        pressed.current = false;
        stop();
      }}
      onClick={() => {
        if (pressed.current) {
          pressed.current = false;
          return;
        }
        if (window.confirm(confirmText)) onConfirm();
      }}
    >
      <span
        aria-hidden
        className={cn('absolute inset-0 -z-10 origin-left', variant === 'danger' ? 'bg-bg/30' : 'bg-danger/20')}
        style={{
          transform: `scaleX(${holding ? 1 : 0})`,
          transition: `transform ${holding ? HOLD_MS : DRAIN_MS}ms ${holding ? 'linear' : 'ease-out'}`,
        }}
      />
      {/* Both labels share one cell, so the button keeps its width when the text changes. */}
      <span className="grid">
        <span aria-hidden={holding || undefined} className={cn('inline-flex items-center justify-center gap-2 [grid-area:1/1]', holding && 'invisible')}>{children}</span>
        <span aria-hidden={!holding || undefined} className={cn('[grid-area:1/1]', !holding && 'invisible')}>Keep holding…</span>
      </span>
    </Button>
  );
}
