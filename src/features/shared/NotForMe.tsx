import { Ban } from 'lucide-react';
import { toast } from 'sonner';
import { useStore } from '@/services/storage/store';
import { Button } from '@/components/ui/button';

/** Adds a dish to the "never suggest" list, with undo. */
export function NotForMeButton({ id, name }: { id: string; name: string }) {
  const addExclusion = useStore((s) => s.addExclusion);
  const removeExclusion = useStore((s) => s.removeExclusion);
  return (
    <Button
      variant="ghost"
      onClick={() => {
        addExclusion('dishes', id);
        toast(`We won’t suggest ${name} again`, { action: { label: 'Undo', onClick: () => removeExclusion('dishes', id) } });
      }}
    >
      <Ban /> Not for me
    </Button>
  );
}
