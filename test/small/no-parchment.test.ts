import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'fs';

// No page draws the parchment (OR-8148; the owner, 6 December: "parchment is a trap … move fully into dark glass";
// 9 December: "Options absolutely cannot be in parchment … mono is the dark glass instrument", the book's overleaf of
// sections on parchment while the library was glass). The folio, the engine's hint for a page read rather than lived
// (Options, the Book, the encyclopedia over the game, creation's book and the callings' wheel), is a form, drawn on
// the game's dark table in its own inks. Read from the stylesheets every page is drawn by: no light colour scheme, no
// parchment paper or its inks, and on every rule of a page read, no ground lighter than the table's glass. The
// ?look= experiments (look.css, Look) are the lookbook's, never a page of the game's, and are not read.
// The one exception is the books (the owner, 13 December: "consider moving back to parchment for encyclopedia";
// OR-8507; asks/2026-12-13-encyclopedia.md (archived: docs-decisions-2026-12-28)): their own light application, in
// books.css alone, every rule of it scoped to the books (data-books, which the frame writes only for the books' theme),
// so that no other page draws it.
const books = 'web/reader/books.css';
const sheets = [...new Bun.Glob('web/reader/**/*.css').scanSync('.')].filter(f => !f.endsWith('/look.css')
  && f !== books).sort();
const css = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = (f: string) => [...css(f).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ at: f, selector: m[1]!.trim(),
  body: m[2]! }));
// The parchment's paper and inks as they had been (folio.css, Folio.ink): any of them back is the parchment back.
const parchment = ['#978668', '#8F7F62', '#857559', '#AE9C7C', '#A39173', '#120C08', '#1E160F', '#221A12', '#4A2E14',
  'rgba(30, 22, 14', 'rgba(42, 33, 25', 'rgba(52, 36, 16'];
const read = new RegExp(['data-theme="folio"', '\\.folio-', '\\.creation-book', '\\.enc-', '\\.book-page', '\\.options-page',
  '\\.notes-book', 'data-instrument="emblems"'].join('|'));
// A ground a rule lays: a background, or the paper and surfaces the page's grounds are drawn from.
const grounds = /(?:background(?:-color)?|--folio-paper|--surface|--raised|--paper)\s*:[^;]*?(#[0-9a-f]{6})\b/gi;
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
describe('no page draws the parchment', () => {
  it('sets no light colour scheme, and none of the parchment\'s paper or inks', () => {
    const found = sheets.flatMap(f => rules(f).flatMap(r => [
      ...(/color-scheme:\s*light/.test(r.body) ? [`${r.at} ${r.selector}: color-scheme light`] : []),
      ...parchment.filter(p => r.body.toUpperCase().includes(p.toUpperCase())).map(p => `${r.at} ${r.selector}: ${p}`)]));
    expect(found).toEqual([]);
  });
  it('lays every page read on the dark: no ground on it lighter than the glass', () => {
    const light = sheets.flatMap(f => rules(f).filter(r => read.test(r.selector)).flatMap(r =>
      [...r.body.matchAll(grounds)]
        .filter(m => luminance(m[1]!) > 0.05).map(m => `${r.at} ${r.selector}: ${m[1]}`)));
    expect(light).toEqual([]);
  });
  it('keeps the books\' parchment to the books: every rule of books.css scoped to them', () => {
    // Each selector of a rule, split at its commas outside any :is() or :not().
    const each = (sel: string) => sel.split(/,(?![^()]*\))/);
    expect(rules(books).filter(r => !each(r.selector).every(x => x.includes('[data-books'))).map(r => r.selector))
      .toEqual([]);
  });
  it('draws the folio in the dark colour scheme', () => {
    const folio = rules('web/reader/folio.css').find(r => r.selector === '[data-theme="folio"]');
    expect(folio?.body).toMatch(/color-scheme:\s*dark/);
  });
});
