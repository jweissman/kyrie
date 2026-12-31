import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ZxScreen, type ZxParts } from '../../web/reader/spectrum/zx-screen';

// The Spectrum's words while a press is answered, at the cheapest rung (OR-7183; test/press-place-browser holds it
// frame by frame): the act's words stand in the lines' place, one line, never after them (set after them the box of
// words had grown a line and the rows moved under the hand); and the status line's place name, longer than its line,
// ends in an ellipsis rather than mid-word (OR-7268, the blind cold play of 2 December: "The stair under the
// fallen s"); and the console line's clock never runs into the way out beside it, and a row's long label wraps
// within the row (OR-8694).
class Busy {
  static readonly css = readFileSync(join(import.meta.dir, '../../web/reader/spectrum.css'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  static html(parts: Partial<ZxParts>): string {
    return renderToStaticMarkup(createElement(ZxScreen.View, { parts: { kind: 'scene', id: 'p',
      lines: [{ text: 'The causeway runs on its piles.' }, { text: 'A boy kneels in the bracken.' }], rows: [], lit: 0,
      ...parts } }));
  }
}
describe('the Spectrum while a press is answered', () => {
  it('sets the act\'s words in the lines\' place, on one line', () => {
    const at = Busy.html({}), busy = Busy.html({ busy: 'You search here.…' });
    expect(at).toContain('The causeway runs on its piles.');
    expect(busy).not.toContain('The causeway runs on its piles.');
    expect(busy).toMatch(/<div class="zx-text"[^>]*><p class="zx-busy" role="status">You search here\.…<\/p>/);
    expect(Busy.css).toMatch(/\.zx-busy \{[^}]*white-space: nowrap[^}]*text-overflow: ellipsis/);
  });
  it('keeps the lines where the page is only marked busy (creation\'s wait, a space)', () => {
    expect(Busy.html({ busy: ' ' })).toContain('The causeway runs on its piles.');
  });
  // "The foot of the stair · Dun…" (OR-7268, OR-13796).
  it('says where one is whole at the head of the words, on as many lines as it takes and never scrolled away', () => {
    const html = Busy.html({ head: ['The stair under the fallen stones', '1 level down', 'Streamhold'] });
    expect(html).toContain('>The stair under the fallen stones<span class="zx-rest">, 1 level down</span>'
      + '<span class="zx-rest">, Streamhold</span></h1><div class="zx-text"');
    const rule = /\.zx-title \{([^}]*)\}/.exec(Busy.css)![1]!;
    expect(rule).toMatch(/flex: none/);
    expect(rule).not.toMatch(/ellipsis|nowrap/);
  });
  // OR-8694: at 390 the console line ran into the way out ("8:00 A.M. GAME"): the line ends in an ellipsis, never a
  // glyph cut at the mark, and the mark stands as far from it as the line's own halves stand apart (two spaces).
  it('keeps the console line and its marks apart at every width', () => {
    expect(Busy.css).toMatch(/\.zx-console-line \{[^}]*text-overflow: ellipsis/);
    expect(Busy.css).toMatch(/\.zx-mark\[data-action="person"\] \{[^}]*margin-left: 2ch/);
  });
  // OR-8694: a label too long for its row wraps within the row. Its words are one cell of the row's grid, a cell that
  // may shrink below its words and breaks them anywhere, so the row grows downward and nothing of it is set after the
  // list; the row is drawn once, its label whole in it.
  it('wraps a label too long for its row within the row, drawn once and whole', () => {
    const label = 'Resolve to find out why the survey outpost on Tethys IV went silent';
    const html = Busy.html({ rows: [{ id: 'aim', label, go: () => undefined }] });
    expect(html.match(/class="zx-row[ "]/g)).toHaveLength(1);
    expect(html.split(label)).toHaveLength(2);
    expect(html).toMatch(new RegExp(`data-row="aim"[^>]*>.*<span class="zx-words">${label}</span>`));
    expect(Busy.css).toMatch(/\.zx-row \{[^}]*grid-template-columns: 1ch minmax\(0, 1fr\) auto/);
    expect(Busy.css).toMatch(/\.zx-words \{[^}]*min-width: 0[^}]*overflow-wrap: anywhere/);
    expect(Busy.css).not.toMatch(/\.zx-words \{[^}]*(nowrap|overflow: hidden)/);
  });
});
