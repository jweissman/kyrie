import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { SheetTree } from '../../../src/frame/sheet-tree';
import type { Screen } from '../../../src/presentation/screen-types';
import { ColourCensus } from '../../support/colour-census';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The backstage owns the page (the owner's
// play, 1 December, OR-5142 and OR-5143: "the backstage needs to own the page … parchment for the whole viewport if
// we're going to do it at all — it doesn't make sense on top of the existing dark glass UI"; the character page "needs
// to be massively condensed; it's busy but also too spacey"). The engine hints the Book's theme (Books.theme), the
// frame applies it: the paper under the whole window, no dark table and no leaf with a shadow laid on it, the head in
// the paper's inks; and the character a statblock, its parts in small type in one view (recomposed 4 December,
// doc/design/character-page.md (archived: docs-prune-2026-12-28): the likeness framed by its face in the head, the
// fight's column the widest; and 11
// December, the frame of three columns).
const rules = [...ColourCensus.rules(readFileSync('web/reader/folio.css', 'utf8'))];
const rule = (test: RegExp) => rules.filter(r => test.test(r.selector));
describe('Interface › The backstage owns the page', () => {
  it('is hinted by the engine, every page of the Book alike', () => {
    const screen = { party: [], items: [], purse: { coin: 0, rations: 0, other: [] }, knowledge: [], objectives: [],
      deadlines: [], done: [], map: [] } as unknown as Screen;
    expect(SheetTree.books(screen).theme).toBe('folio');
    expect(readFileSync('web/reader/stage/book-stage.tsx', 'utf8')).toMatch(/question\?\.books\?\.theme/);
  });
  // On the dark glass since OR-8148 (the owner, 9 December: "Options absolutely cannot be in parchment"): the game's
  // table under the whole window, as the library's, never the parchment it had been (test/small/no-parchment).
  it('lays the dark table under the whole window, no glass slab and no leaf laid on it', () => {
    const frame = rule(/^:root \.shell \.frame > \[data-theme="folio"\]/);
    expect(frame.some(r => /width: var\(--vw\)/.test(r.body) && /height: var\(--vh\)/.test(r.body))).toBe(true);
    expect(frame.some(r => /background:[^;]*var\(--folio-paper\)/.test(r.body))).toBe(true);
    expect(rule(/^\[data-theme="folio"\]$/)[0]!.body).toMatch(/--folio-paper: #0D1014/);
    expect(rules.filter(r => /data-theme="folio"/.test(r.selector) && /backdrop-filter: blur/.test(r.body))
      .map(r => r.selector)).toEqual([]);
    const sheet = rule(/^:root \[data-theme="folio"\] \.folio-sheet\.folio-sheet$/)[0]!;
    expect(sheet.body).toMatch(/background: none/);
    expect(sheet.body).toMatch(/box-shadow: none/);
    expect(rule(/^\.shell:has\(\[data-theme="folio"\]\)$/)[0]!.body).toMatch(/var\(--folio-paper\)/);
  });
  // Recomposed 11 December (doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28), slice 1): the
  // frame of three columns, the first
  // its own width (the character and the body), the likeness 96 px, the qualities three by two.
  it('sets the character in a frame of three columns: the body, their abilities and their progress', () => {
    const body = (s: string) => rules.filter(r => r.selector.includes(s)).map(r => r.body).join(' ');
    expect(body('.character .head-of .likeness')).toMatch(/width: 96px/);
    expect(body('.character .head-of .who')).toMatch(/var\(--fs-title\)/);
    expect(rules.find(r => r.selector === ':root [data-theme="folio"] .character .values')?.body)
      .toMatch(/repeat\(3, minmax\(0, 1fr\)\)/);
    expect(rules.find(r => r.selector === ':root [data-theme="folio"] .character .sheet-frame')?.body)
      .toMatch(/grid-template-columns: 288px minmax\(0, 1fr\) 312px/);
    expect(body('.character .gauge .bar')).toMatch(/height: 8px/);
  });
});
