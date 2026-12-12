import { describe, expect, it } from 'vitest';
import { EMPTY_EXCLUSIONS } from '@/types/preferences';
import { chatCandidates } from './candidates';
import { CHAT_LIMITS } from './types';

describe('chatCandidates', () => {
  it('fits every dish within what the server accepts', () => {
    const all = chatCandidates(EMPTY_EXCLUSIONS, ['cook', 'order']);
    expect(all.length).toBeGreaterThan(100);
    expect(all.length).toBeLessThanOrEqual(CHAT_LIMITS.candidates);
    for (const c of all) {
      expect(c.id).toMatch(CHAT_LIMITS.id);
      expect(c.name.length).toBeLessThanOrEqual(CHAT_LIMITS.name);
      expect(c.info.length).toBeLessThanOrEqual(CHAT_LIMITS.info);
    }
  });

  it('names a dish\'s main ingredients, without spices or staples', () => {
    const info = chatCandidates(EMPTY_EXCLUSIONS, ['cook']).find((c) => c.id === 'thalipeeth')?.info ?? '';
    expect(info).toContain('; with jowar flour (sorghum millet), bajra flour (pearl millet)');
    expect(info).not.toMatch(/turmeric|salt|water/);
  });

  it('leaves out dishes with an excluded ingredient, and keeps to the kinds asked for', () => {
    const ids = (ex = EMPTY_EXCLUSIONS) => chatCandidates(ex, ['cook']).map((c) => c.id);
    expect(ids()).toContain('egg-curry');
    expect(ids({ ...EMPTY_EXCLUSIONS, ingredients: ['egg'] })).not.toContain('egg-curry');
    expect(chatCandidates(EMPTY_EXCLUSIONS, ['order']).every((c) => c.kind === 'order')).toBe(true);
  });
});
