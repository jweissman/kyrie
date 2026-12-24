import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';

// The lenses taken up stand in one row under the rail wherever the rail stands at the head of the page, and the place's
// head leaves them their room (OR-10905: in two rows at 820 by 1180 they had stood over the first line told; DR-027,
// nothing floats over text). The contact sheets' geometry measures the page itself (`overlap`, hour/look-lens).
describe('the lenses taken up on an upright tablet', () => {
  const css = readFileSync('web/reader/scale.css', 'utf8');
  const strip = String.raw`\.shell\.scene-full:has\(\.scene-rail\[data-fold="folded"\]\.unfolded\) \{([^}]*)\}`;
  const at = (media: string) => new RegExp(`@media ${media.replace(/[()]/g, '\\$&')} \\{\\s*${strip}`).exec(css)?.[1] ?? '';
  it('stand in one row, as on a phone, the head beside them giving way', () => {
    for (const media of ['(max-width: 599px)',
      '(min-width: 600px) and (max-width: 899px), (min-width: 600px) and (orientation: portrait)']) {
      expect(at(media)).toContain('--fold-wrap: nowrap');
      expect(at(media)).toContain('--fold-max: none');
    }
    // Five marks of 44 px, a gap of 8 between them, the strip's own padding and edges, and a gap to the head.
    const room = Number(/--rail-room: (\d+)px/.exec(at('(min-width: 600px) and (max-width: 899px), (min-width: 600px) and (orientation: portrait)'))?.[1]);
    expect(room).toBeGreaterThanOrEqual(5 * 44 + 4 * 8 + 2 * 6 + 2 + 12);
  });
});
