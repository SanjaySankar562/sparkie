import { describe, expect, it } from 'vitest';
import { stretchFrames } from './glide-pill';

// translateX(<left>px) scaleX(<width / 100>) back into the two edges.
const edgesOf = (frame: Keyframe) => {
  const [, left, scale] = /translateX\(([-\d.]+)px\) scaleX\(([-\d.]+)\)/.exec(String(frame.transform))!.map(Number);
  return { left: left!, right: left! + scale! * 100 };
};

describe('stretchFrames', () => {
  it('moves the front edge first and ends exactly on the new tab, either way', () => {
    const a = { left: 0, right: 50 };
    const b = { left: 200, right: 260 };
    const right = stretchFrames(a, b).map(edgesOf);
    expect(right[3]!.right - a.right).toBeGreaterThan(right[3]!.left - a.left); // going right: right edge leads
    expect(right.at(-1)!.left).toBeCloseTo(200);
    expect(right.at(-1)!.right).toBeCloseTo(260);

    const left = stretchFrames(b, a).map(edgesOf);
    expect(b.left - left[3]!.left).toBeGreaterThan(b.right - left[3]!.right); // going left: left edge leads
    expect(left.at(-1)!.right).toBeCloseTo(50);
  });
});
