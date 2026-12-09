import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';

// The game's mark has a band of its own over an upright conversation (OR-8300: at 390 by 844 what was said had scrolled
// up under the mark, "You ask the tinker's daughter" under Game): the conversation, which scrolls as one page (OR-149),
// starts under the band, so that no line of it is ever drawn under the mark; the frame's geometry census holds it.
describe('the game\'s mark over a conversation', () => {
  const css = readFileSync('web/reader/talk.css', 'utf8');
  it('keeps its band at the top of an upright conversation, the page scrolling under its edge', () => {
    expect(css).toContain('.talk { box-sizing: border-box; border-top: calc(env(safe-area-inset-top) + 40px) solid '
      + 'var(--ground); }');
    expect(css).toContain('.talk { overflow-y: auto; grid-template-rows: auto auto; }');
  });
});
