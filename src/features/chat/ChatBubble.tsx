import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Link, useLocation } from 'react-router';
import { MessageCircle, RefreshCw, Send } from 'lucide-react';
import { api, ApiError } from '@/services/api/client';
import { chatCandidates, watchPoolTitle } from '@/services/chat/candidates';
import { searchDishes } from '@/services/search/search';
import { useMealSearch, useTitleSearch } from '@/features/search/useTitleSearch';
import type { ChatCandidate, ChatKind, ChatMessage, ChatReply } from '@/services/chat/types';
import type { WatchTitle } from '@/services/streaming/types';
import { useStore } from '@/services/storage/store';
import { useHealth } from '@/hooks/useHealth';
import { Sheet } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input, Notice, Spinner } from '@/components/ui/primitives';
import { VoiceButton } from '@/components/shared/VoiceButton';
import { cn } from '@/utils/cn';

interface Pick extends ChatCandidate {
  /** For a Watch pick: the title as it was on the wheel, to open on the Watch page. */
  watch?: WatchTitle;
}

interface Bubble extends ChatMessage {
  picks?: Pick[];
  search?: string;
}

const MAX_SENT = 12; // the server accepts at most 12 messages
const MAX_TEXT = 500;
const MAX_FOUND = 3; // of each kind; the Search link has the rest
const CARD = 'w-[85%] rounded-xl border border-border px-3 py-2 text-sm hover:bg-surface-2';

interface FoundProps {
  query: string;
  /** Whether the server can search films and series. */
  live: boolean;
  onOpen: () => void;
  /** The chat's end, scrolled to when films and series arrive below the reply. */
  endRef: RefObject<HTMLDivElement | null>;
}

/** What Sparkie's Search finds for a dish or title the bot couldn't pick, under its reply. */
function Found({ query, live, onOpen, endRef }: FoundProps) {
  const dishes = useMemo(() => searchDishes(query).slice(0, MAX_FOUND), [query]);
  const titles = useTitleSearch(query, live);
  const shown = titles.status === 'done' ? titles.results.slice(0, MAX_FOUND) : [];
  const meals = useMealSearch(query, dishes.length === 0);
  const mealsShown = meals.status === 'done' ? meals.results.slice(0, MAX_FOUND) : [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [endRef, titles.status, meals.status]);

  return (
    <>
      {dishes.map((h) => (
        <Link key={`${h.kind}:${h.id}`} to={h.to} onClick={onOpen} className={CARD}>
          <span className="font-medium">
            {h.emoji} {h.name}
          </span>
          <span className="block text-xs text-muted">{h.kind === 'cook' ? 'Cook at home' : 'Order in'}</span>
        </Link>
      ))}
      {meals.status === 'loading' && <Spinner label="Searching more recipes" />}
      {mealsShown.map((m) => (
        <Link key={m.id} to={`/cook/meal/${m.id}`} onClick={onOpen} className={CARD}>
          <span className="font-medium">🍲 {m.name}</span>
          <span className="block text-xs text-muted">Cook at home · recipe from TheMealDB</span>
        </Link>
      ))}
      {titles.status === 'loading' && <Spinner label="Searching films and series" />}
      {shown.map((t) => (
        <Link key={t.id} to="/watch" state={{ title: t }} onClick={onOpen} className={CARD}>
          <span className="font-medium">{t.title}</span>
          <span className="block text-xs text-muted">
            {t.media === 'tv' ? 'Series' : 'Film'}
            {t.year ? ` · ${t.year}` : ''} · see where to watch it
          </span>
        </Link>
      ))}
      <Link to={`/search?q=${encodeURIComponent(query)}`} onClick={onOpen} className={CARD}>
        <span className="font-medium">
          {dishes.length || mealsShown.length || shown.length ? 'More results for' : 'Search for'} “{query}”
        </span>
        <span className="block text-xs text-muted">Dishes, films and series, and where to watch them</span>
      </Link>
    </>
  );
}

function kindsFor(path: string): ChatKind[] {
  if (path.startsWith('/cook')) return ['cook'];
  if (path.startsWith('/order')) return ['order'];
  if (path.startsWith('/watch')) return ['watch'];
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
  const watching = kindsFor(pathname).includes('watch');
  const endRef = useRef<HTMLDivElement>(null);

  // Braces matter: newer browsers return a Promise from scrollIntoView, which React would call as a cleanup.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, status]);

  async function ask(history: Bubble[]) {
    setStatus({ kind: 'busy' });
    const candidates = chatCandidates(exclusions, kindsFor(pathname));
    if (candidates.length === 0) {
      setStatus({ kind: 'error', message: watching ? 'Your Watch wheel has no titles yet. Wait for them to load, or loosen the filters.' : 'Every dish is ruled out by your exclusions.' });
      return;
    }
    let sent = history.slice(-MAX_SENT).map(({ role, text }) => ({ role, text: text.slice(0, MAX_TEXT) }));
    while (sent[0]?.role === 'model') sent = sent.slice(1);
    try {
      const r = await api<ChatReply>('/api/chat', { method: 'POST', body: { messages: sent, candidates }, timeoutMs: 20_000 });
      const byId = new Map(candidates.map((c) => [c.id, c]));
      const picks = r.picks
        .map((id) => byId.get(id))
        .filter((c): c is ChatCandidate => !!c)
        .map((c): Pick => (c.kind === 'watch' ? { ...c, watch: watchPoolTitle(c.id) } : c));
      setMessages([...history, { role: 'model', text: r.reply, picks, search: r.search }]);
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
        className="fixed right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 size-14 rounded-full shadow-accent-lg md:right-6 md:bottom-6"
      >
        <MessageCircle className="size-6" />
      </Button>

      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Ask Sparkie"
        description={watching ? 'Tell me your mood and I’ll pick from your Watch wheel.' : 'Tell me your mood, diet or cravings and I’ll suggest dishes.'}
        footer={
          ready && (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <Input
                aria-label="Your message"
                placeholder={watching ? 'Something light and funny…' : 'Something quick and spicy for dinner…'}
                value={draft}
                maxLength={MAX_TEXT}
                onChange={(e) => setDraft(e.target.value)}
              />
              <VoiceButton label="Speak your message" onText={(t) => setDraft(t.slice(0, MAX_TEXT))} />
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
              Chats go to Google Gemini. On Google’s free plan they may be used to improve Google’s products, so don’t share personal details. {watching ? 'Suggestions come from the titles on your Watch wheel.' : 'Suggestions come from Sparkie’s own dishes; check allergens yourself.'}{' '}
              <Link to="/privacy" onClick={() => setOpen(false)} className="underline">
                Privacy
              </Link>
            </p>
            {messages.length === 0 && (
              <p className="rounded-2xl bg-surface-2 px-4 py-3 text-sm">{watching ? 'Hi! What are you in the mood to watch?' : 'Hi! What are you in the mood for? Cooking at home or ordering in?'}</p>
            )}
            {messages.map((m, i) => (
              <div key={i} className={cn('flex flex-col gap-2', m.role === 'user' ? 'items-end' : 'items-start')}>
                <p className={cn('max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap', m.role === 'user' ? 'bg-accent text-accent-fg' : 'bg-surface-2')}>{m.text}</p>
                {m.picks?.map((p) => (
                  <Link
                    key={p.id}
                    to={p.kind === 'cook' ? `/cook/recipe/${p.id}` : p.kind === 'order' ? `/order?pick=${p.id}` : '/watch'}
                    state={p.watch ? { title: p.watch } : undefined}
                    onClick={() => setOpen(false)}
                    className={CARD}
                  >
                    <span className="font-medium">{p.name}</span>
                    <span className="line-clamp-2 block text-xs text-muted">{p.kind === 'cook' ? 'Cook at home' : p.kind === 'order' ? 'Order in' : 'Watch'} · {p.info}</span>
                  </Link>
                ))}
                {m.search && <Found query={m.search} live={health?.movies === true} onOpen={() => setOpen(false)} endRef={endRef} />}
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
