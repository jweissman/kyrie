import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';

// OR-7708 (the owner, 6 December): on the callings' page the name fades in slowly beneath the front emblem, in the
// emblems' own sepia, and no row's words lie in the folio's near-black ink directly on the parchment.
const css = readFileSync('web/reader/creation.css', 'utf8');
const wheel = readFileSync('web/reader/creation/calling-wheel.tsx', 'utf8');
describe('The callings fade', () => {
  it("names the front emblem in the emblem's ink, fading in slowly from nothing, never the folio's black", () => {
    const name = /\.calling-wheel \.wheel-name \{[^}]*\}/.exec(css)![0];
    expect(name).toMatch(/color: var\(--emblem-ink/);
    expect(name).toMatch(/animation: wheel-name-in (\d{4})ms/);
    expect(css).toMatch(/@keyframes wheel-name-in \{ from \{ opacity: 0; \} to \{ opacity: 1; \} \}/);
    expect(wheel).toMatch(/<p key=\{front\?\.id\} className="wheel-name"/);
    const rows = css.split('\n').filter(l => l.includes('data-instrument="emblems"') && l.includes('choice-row'));
    expect(rows.join('\n')).not.toMatch(/color: var\(--ink\)/);
  });
});
