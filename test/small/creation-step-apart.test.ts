import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';

// Creation's step marker set apart from the page's title, with no rule under it (the owner's playtest, 12 December,
// night, OR-8369): at 30 px above the title, the marker's 34 had run "CALLING" and its rule into "Choose your
// calling". It stands at the safe zone's top and the making's pages begin lower by its room; the pip and the word say
// where the making stands. Seen on the contact sheets at 1280, 820 and 390 (the make walk: no breach of the frame, the
// marker on its own line); these hold the rules that do it.
const css = readFileSync('web/reader/creation.css', 'utf8');

describe('creation\'s step marker', () => {
  it('stands at the safe top, the pages begun lower by its room', () => {
    expect(css).toMatch(/\.composed \{ --page-top: calc\(var\(--safe-t\) \+ 48px\); \}/);
    expect(css).toMatch(/\.stages-rail \{ position: absolute; left: 10%; top: var\(--safe-t\);/);
  });
  it('draws no rule under the step it stands at', () => {
    expect(css).not.toMatch(/\.stages-rail[^{]*\.stage-name \{[^}]*box-shadow/);
  });
});
