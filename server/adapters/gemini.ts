// The chat helper, powered by Google Gemini (https://ai.google.dev). Requires SPARKIE_GEMINI_API.
// It may suggest only the candidates the app sends (dishes, or the Watch wheel's titles), and any other id it returns is dropped.
import type { ChatCandidate, ChatMessage, ChatReply } from '../../src/services/chat/types.ts';
import { PublicError } from '../errors.ts';

const MODEL = 'gemini-3.5-flash-lite';
const API = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const MAX_PICKS = 3;
const MAX_SEARCH = 100; // what /api/watch/search accepts

const SHOWN_BELOW = `The app shows what Sparkie's Search finds for it below your reply, so end with something like "I looked it up for you below." Never say you can't help with it, and never that it was found.`;
// Dishes can always be looked up (they're in the app); films and series only when the server has TMDB.
const LOOKUP = {
  titles: `If they named a specific title, put only that title in "search" (no words like film, movie, series or recipe); never put a mood or genre there. ${SHOWN_BELOW}`,
  dishesOnly: `If they named a specific dish, put only its name in "search" (no words like recipe); never put a mood or genre there. ${SHOWN_BELOW} Films and shows can't be looked up here: for one, leave "search" empty.`,
};

const system = (titleSearch: boolean) => `You are Sparkie's helper. Sparkie is an app that helps people in India decide what to cook at home, order in, or watch.
Chat briefly and warmly about mood, hunger, diet, time, cravings or what they feel like watching, then suggest up to ${MAX_PICKS} items.
Rules:
- Suggest only items from the CANDIDATES list, and put their ids in "picks". Never invent dishes, films or shows.
- If the request is too vague to choose, ask one short question and leave "picks" empty.
- Keep "reply" under 80 words, plain text, no markdown.
- Mention allergies only if the person does; then never promise a dish is safe and tell them to check the ingredients.
- If they name a dish, film or show that isn't in the CANDIDATES, or ask for something the CANDIDATES don't cover (food when only films and shows are listed, or the other way round), say it isn't among the picks you can offer here, and leave "picks" empty. ${titleSearch ? LOOKUP.titles : LOOKUP.dishesOnly} Never claim a page has it, and never say where it streams.
- Films, series and food are on topic, even ones not in the CANDIDATES. Politely decline anything else.`;

const SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string', description: 'The message to show the person.' },
    picks: { type: 'array', items: { type: 'string' }, description: `Up to ${MAX_PICKS} candidate ids.` },
    search: { type: 'string', description: 'Only the title of a dish, film or show they asked for that is not in the CANDIDATES. Empty otherwise.' },
  },
  required: ['reply', 'picks'],
};

const HOW: Record<ChatCandidate['kind'], string> = { cook: 'cook at home', order: 'order in', watch: 'watch' };

export interface ChatAdapter {
  chat(messages: ChatMessage[], candidates: ChatCandidate[]): Promise<ChatReply>;
}

interface RawResponse {
  promptFeedback?: { blockReason?: string };
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

/** titleSearch: whether the server can look up films and series (it has TMDB). */
export function createGemini(apiKey: string, fetchImpl: typeof fetch = fetch, { titleSearch = true } = {}): ChatAdapter {
  const SYSTEM = system(titleSearch);
  return {
    async chat(messages, candidates) {
      const list = candidates.map((c) => `${c.id} | ${HOW[c.kind]} | ${c.name} | ${c.info}`).join('\n');
      const body = {
        systemInstruction: { parts: [{ text: `${SYSTEM}\n\nCANDIDATES (id | how | name | details):\n${list}` }] },
        contents: messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
        generationConfig: { responseMimeType: 'application/json', responseJsonSchema: SCHEMA, maxOutputTokens: 2048 }, // thinking tokens count here too
      };
      let res: Response;
      try {
        res = await fetchImpl(API, {
          method: 'POST',
          headers: { 'x-goog-api-key': apiKey, 'content-type': 'application/json' },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(15_000),
        });
      } catch {
        throw new PublicError(504, 'chat_unavailable', 'The chat helper didn’t respond. Try again.');
      }
      if (res.status === 429) throw new PublicError(429, 'chat_quota', 'The chat helper is busy or has used up today’s limit. Try again later.');
      // A bad key comes back as 400 API_KEY_INVALID, not 401.
      const badKey = res.status === 400 && (await res.clone().text()).includes('API_KEY_INVALID');
      if (res.status === 401 || res.status === 403 || badKey) throw new PublicError(503, 'chat_auth', 'The server’s Gemini key was rejected.');
      // 503 is common: Gemini is briefly overloaded.
      if (res.status >= 500) throw new PublicError(502, 'chat_unavailable', 'The chat helper is busy right now. Try again in a moment.');
      if (!res.ok) throw new PublicError(502, 'chat_unavailable', `The chat helper answered ${res.status}.`);

      const data = (await res.json()) as RawResponse;
      const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
      let out: Partial<ChatReply>;
      try {
        out = JSON.parse(text) as Partial<ChatReply>;
      } catch {
        out = {};
      }
      if (typeof out.reply !== 'string' || !out.reply.trim()) {
        if (data.promptFeedback?.blockReason) return { reply: 'I can’t help with that one. Ask me about something to eat or watch!', picks: [] };
        throw new PublicError(502, 'chat_unavailable', 'The chat helper gave an empty answer. Try again.');
      }
      const ids = new Set(candidates.map((c) => c.id));
      const picks = [...new Set(Array.isArray(out.picks) ? out.picks : [])].filter((id) => typeof id === 'string' && ids.has(id)).slice(0, MAX_PICKS);
      const search = typeof out.search === 'string' ? out.search.trim().slice(0, MAX_SEARCH) : '';
      return { reply: out.reply.trim(), picks, ...(search.length >= 2 && { search }) };
    },
  };
}
