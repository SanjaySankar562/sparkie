import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { MessageCircle, RefreshCw, Send } from 'lucide-react';
import { api, ApiError } from '@/services/api/client';
import { chatCandidates } from '@/services/chat/candidates';
import type { ChatCandidate, ChatKind, ChatMessage, ChatReply } from '@/services/chat/types';
import { useStore } from '@/services/storage/store';
import { useHealth } from '@/hooks/useHealth';
import { Sheet } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input, Notice, Spinner } from '@/components/ui/primitives';
import { cn } from '@/utils/cn';

interface Bubble extends ChatMessage {
  picks?: ChatCandidate[];
}

const MAX_SENT = 12; // the server accepts at most 12 messages
const MAX_TEXT = 500;

function kindsFor(path: string): ChatKind[] {
  if (path.startsWith('/cook')) return ['cook'];
  if (path.startsWith('/order')) return ['order'];
  return ['cook', 'order'];
}

/** The floating chat helper. Conversations live only here, in memory: nothing is stored or synced. */
export default function ChatBubble() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Bubble[]>([]);
  const [draft, setDraft] = useState('');
  const [status, setStatus] = useState<{ kind: 'idle' | 'busy' } | { kind: 'error'; message: string }>({ kind: 'idle' });
  const health = useHealth();
  const exclusions = useStore((s) => s.exclusions);
  const { pathname } = useLocation();
  const endRef = useRef<HTMLDivElement>(null);

  // Braces matter: newer browsers return a Promise from scrollIntoView, which React would call as a cleanup.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, status]);

  async function ask(history: Bubble[]) {
    setStatus({ kind: 'busy' });
    const candidates = chatCandidates(exclusions, kindsFor(pathname));
    let sent = history.slice(-MAX_SENT).map(({ role, text }) => ({ role, text: text.slice(0, MAX_TEXT) }));
    while (sent[0]?.role === 'model') sent = sent.slice(1);
    try {
      const r = await api<ChatReply>('/api/chat', { method: 'POST', body: { messages: sent, candidates }, timeoutMs: 20_000 });
      const byId = new Map(candidates.map((c) => [c.id, c]));
      const picks = r.picks.map((id) => byId.get(id)).filter((c): c is ChatCandidate => !!c);
      setMessages([...history, { role: 'model', text: r.reply, picks }]);
      setStatus({ kind: 'idle' });
    } catch (e) {
      setStatus({ kind: 'error', message: e instanceof ApiError ? e.message : 'Couldn’t reach the chat helper.' });
    }
  }

  function send() {
    const text = draft.trim().slice(0, MAX_TEXT);
    if (!text || status.kind === 'busy') return;
    const next = [...messages, { role: 'user' as const, text }];
    setMessages(next);
    setDraft('');
    void ask(next);
  }

  const ready = health?.chat === true;

  return (
    <>
      <Button
        size="icon"
        aria-label="Chat with Sparkie"
        onClick={() => setOpen(true)}
        className="fixed right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 size-14 rounded-full shadow-pop md:right-6 md:bottom-6"
      >
        <MessageCircle className="size-6" />
      </Button>

      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Ask Sparkie"
        description="Tell me your mood, diet or cravings and I’ll suggest dishes."
        footer={
          ready && (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <Input aria-label="Your message" placeholder="Something quick and spicy for dinner…" value={draft} maxLength={MAX_TEXT} onChange={(e) => setDraft(e.target.value)} />
              <Button type="submit" size="icon" aria-label="Send" disabled={!draft.trim() || status.kind === 'busy'}>
                <Send />
              </Button>
            </form>
          )
        }
      >
        {health === null ? (
          <Spinner label="Loading" />
        ) : !ready ? (
          <Notice title="The chat helper isn’t set up">This server has no Gemini key, so the chat is off. The wheels still work as usual.</Notice>
        ) : (
          <div className="space-y-3" aria-live="polite">
            <p className="text-xs text-subtle">
              Chats go to Google Gemini. On Google’s free plan they may be used to improve Google’s products, so don’t share personal details. Suggestions come from Sparkie’s own dishes; check
              allergens yourself.{' '}
              <Link to="/privacy" onClick={() => setOpen(false)} className="underline">
                Privacy
              </Link>
            </p>
            {messages.length === 0 && <p className="rounded-2xl bg-surface-2 px-4 py-3 text-sm">Hi! What are you in the mood for? Cooking at home or ordering in?</p>}
            {messages.map((m, i) => (
              <div key={i} className={cn('flex flex-col gap-2', m.role === 'user' ? 'items-end' : 'items-start')}>
                <p className={cn('max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap', m.role === 'user' ? 'bg-accent text-accent-fg' : 'bg-surface-2')}>{m.text}</p>
                {m.picks?.map((p) => (
                  <Link
                    key={p.id}
                    to={p.kind === 'cook' ? `/cook/recipe/${p.id}` : `/order?pick=${p.id}`}
                    onClick={() => setOpen(false)}
                    className="w-[85%] rounded-xl border border-border px-3 py-2 text-sm hover:bg-surface-2"
                  >
                    <span className="font-medium">{p.name}</span>
                    <span className="block text-xs text-muted">{p.kind === 'cook' ? 'Cook at home' : 'Order in'} · {p.info}</span>
                  </Link>
                ))}
              </div>
            ))}
            {status.kind === 'busy' && <Spinner label="Thinking" />}
            {status.kind === 'error' && (
              <Notice
                tone="warning"
                action={
                  <Button variant="outline" size="sm" onClick={() => void ask(messages)}>
                    <RefreshCw /> Try again
                  </Button>
                }
              >
                {status.message}
              </Notice>
            )}
            <div ref={endRef} />
          </div>
        )}
      </Sheet>
    </>
  );
}
