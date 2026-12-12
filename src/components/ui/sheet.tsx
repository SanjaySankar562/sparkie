import * as React from 'react';
import { Dialog } from 'radix-ui';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** bottom = mobile drawer; right = desktop side panel; responsive = bottom on mobile, right on desktop. */
  side?: 'bottom' | 'right' | 'responsive';
}

export function Sheet({ open, onOpenChange, title, description, children, footer, side = 'responsive' }: SheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
        <Dialog.Content
          className={cn(
            'fixed z-50 flex flex-col bg-surface shadow-pop focus:outline-none',
            side === 'bottom' && 'inset-x-0 bottom-0 max-h-[88dvh] rounded-t-3xl',
            side === 'right' && 'inset-y-0 right-0 w-full max-w-md',
            side === 'responsive' && 'inset-x-0 bottom-0 max-h-[88dvh] rounded-t-3xl md:inset-x-auto md:inset-y-0 md:right-0 md:max-h-none md:w-full md:max-w-md md:rounded-none',
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-border px-5 pt-4 pb-3">
            <div>
              <Dialog.Title className="font-display text-lg font-semibold">{title}</Dialog.Title>
              {description ? (
                <Dialog.Description className="text-sm text-muted">{description}</Dialog.Description>
              ) : (
                <Dialog.Description className="sr-only">{title}</Dialog.Description>
              )}
            </div>
            <Dialog.Close className="-mr-2 rounded-full p-2 text-muted hover:bg-surface-2 hover:text-fg" aria-label="Close">
              <X className="size-5" />
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
          {footer && <div className="border-t border-border px-5 py-3 pb-safe">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
