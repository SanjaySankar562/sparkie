// The chat helper: the browser sends the conversation plus Sparkie's own dishes (or the Watch wheel's titles) as candidates,
// and the server asks Gemini to pick among them. Shared by the app and the API server (types only).

export const CHAT_KINDS = ['cook', 'order', 'watch'] as const;
export type ChatKind = (typeof CHAT_KINDS)[number];

/** Limits the server enforces on each candidate (the app's catalog must fit them). */
export const CHAT_LIMITS = { id: /^[a-z0-9-]{1,60}$/, name: 80, info: 160, candidates: 300 } as const;

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

/** One dish or title the bot may suggest. `info` is a short description: diet, cuisine, time, meal types; for a title, type, year, genres. */
export interface ChatCandidate {
  kind: ChatKind;
  id: string;
  name: string;
  info: string;
}

export interface ChatReply {
  reply: string;
  /** Candidate ids, at most 3. The server drops any id that wasn't a candidate. */
  picks: string[];
  /** A dish or title they asked for that wasn't a candidate; the app links it to Search. */
  search?: string;
}
