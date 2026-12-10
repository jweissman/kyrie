import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';

// Two marks drawn where nothing asked for them (the owner's playtest, 13 December), read from the page's own
// stylesheets. A row's diamond is drawn by .act::before for every act, and a glyph (a rail mark, a likeness, the
// fight's reticle) is an act too: it stood as a small square behind the rail's glyphs (OR-8421).
// And what is told stands on its own ground, which with nothing told had stood as an empty black box (OR-8420).
// Seen in the built page at 1280 (the oubliette's first page, its telling emptied: no ground, no padding, the glyph's
// ::before none); these hold the rules that do it.
class Sheet {
  static text(file: string): string { return readFileSync(file, 'utf8'); }
}

describe('what is drawn only where there is something', () => {
  it('a glyph draws no row diamond', () => {
    expect(Sheet.text('web/reader/reader.css')).toMatch(/\.act\.act-glyph::before \{ content: none; \}/);
  });
  it('nothing told draws no ground', () => {
    expect(Sheet.text('web/reader/rest.css'))
      .toMatch(/\.told-col:not\(:has\(p, h1, h2, h3, li, figure, img\)\) \{\s*padding: 0; background: none; \}/);
  });
});
