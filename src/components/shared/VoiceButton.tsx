import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

// The Web Speech API isn't in TypeScript's DOM types yet; this is the part Sparkie uses.
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

interface VoiceButtonProps {
  /** Called with the words heard so far, again as they firm up. */
  onText: (text: string) => void;
  label: string;
}

/**
 * Speech to text with the browser's own recognition. Hidden where the browser has none (e.g. Firefox).
 * Chrome sends the audio to Google and Safari to Apple; the privacy page says so.
 */
export function VoiceButton({ onText, label }: VoiceButtonProps) {
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const Ctor = recognitionCtor();

  useEffect(() => {
    return () => {
      rec.current?.abort();
    };
  }, []);

  if (!Ctor) return null;

  function toggle() {
    if (rec.current) {
      rec.current.stop();
      return;
    }
    const r = new Ctor!();
    r.lang = 'en-IN';
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => onText(Array.from(e.results, (res) => res[0]?.transcript ?? '').join(''));
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        toast.error('The microphone is blocked', { description: 'Allow the microphone for this site in your browser’s settings.' });
      } else if (e.error !== 'aborted' && e.error !== 'no-speech') {
        toast.error('Voice input didn’t work. Try again or type instead.');
      }
    };
    r.onend = () => {
      rec.current = null;
      setListening(false);
    };
    rec.current = r;
    try {
      r.start();
      setListening(true);
    } catch {
      rec.current = null;
    }
  }

  return (
    <Button type="button" variant={listening ? 'primary' : 'ghost'} size="icon" aria-label={listening ? 'Stop listening' : label} aria-pressed={listening} onClick={toggle}>
      {listening ? <MicOff /> : <Mic />}
    </Button>
  );
}
