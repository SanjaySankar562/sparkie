import { toast } from 'sonner';

/** Share with the native share sheet when available, otherwise copy to the clipboard. */
export async function shareOrCopy({ title, text, url }: { title: string; text: string; url: string }): Promise<void> {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    toast.success('Link copied');
  } catch {
    toast.error('Couldn’t share. Copy the address bar link instead.');
  }
}
