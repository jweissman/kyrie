import { describe, expect, it } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Folio } from '../../src/handbook/folio';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../src/item-catalog';
import { Handbooks } from '../../src/handbook/handbooks';
import { HandbookPublisher } from '../../src/handbook/publish';
import { EncyclopediaHtml } from '../../src/handbook/encyclopedia-html';
import { HandbookStyle } from '../../src/handbook/style';
import { EncyclopediaPlates } from '../../src/handbook/encyclopedia-plates';
import { BookPages } from '../../src/creation/book-pages';

// The books' material (OR-8507; the owner, 13 December, the lead's call: asks/2026-12-13-encyclopedia.md (archived:
// docs-decisions-2026-12-28)): one parchment for the book apart and the book in the frame, its paper and inks the same
// in both (Folio.ink and books.css), its plates printed in the book's ink (scripts/ink-plates.py), and the theme the
// engine's hint for every page of the books, the Spectrum's dress standing over it where Options sets it.
const css = readFileSync(join(import.meta.dir, '../../web/reader/books.css'), 'utf8');
const token = (name: string): string => new RegExp(`--${name}:\\s*([^;]+);`).exec(css)?.[1]?.trim() ?? '';
const book = HandbookPublisher.book(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon));
// A PNG's palette (its PLTE chunk), as hex colours.
const palette = (file: string): string[] => {
  const bytes = readFileSync(file), at = bytes.indexOf('PLTE'), n = bytes.readUInt32BE(at - 4);
  const out: string[] = [];
  for (let i = 0; i < n; i += 3) {
    out.push(`#${[0, 1, 2].map(k => bytes[at + 4 + i + k]!.toString(16).padStart(2, '0')).join('').toUpperCase()}`);
  }
  return out;
};
describe('the books\' material', () => {
  it('lays the book in the frame on the same paper and inks as the book apart', () => {
    const { paper, ink, dim, faint, rubric, hair } = Folio.ink;
    expect([token('folio-paper'), token('ink'), token('dim'), token('faint'), token('rubric'), token('hair')])
      .toEqual([paper, ink, dim, faint, rubric, hair]);
  });
  // The paper once behind the page (OR-12419): laid under its words, with a slow noise worked out by the browser, it
  // had been most of a chapter's painting, and painted again with every part that scrolled in.
  it('lays the paper on one layer behind the page, its slow mottle a picture, alike in every book', async () => {
    const apart = new EncyclopediaHtml(book).page('A page', '');
    const ground = /url\("data:image\/svg[^"]*feTurbulence[^"]*"\)/g;
    for (const [said, sheet, laid] of [['apart', apart, 'body::before'], ['handbooks', HandbookStyle.css, 'body::before'],
      ['in the frame', css, '[data-books][data-theme="folio"]::before']] as const) {
      const layer = sheet.slice(sheet.indexOf(`${laid} {`)).split('}')[0]!;
      expect([said, sheet.match(ground), layer.match(ground)]).toEqual([said, [Folio.grain], [Folio.grain]]);
      const held = expect.stringMatching(/position: (?:fixed|absolute); inset: 0; z-index: -1;/);
      expect([said, layer]).toEqual([said, held]);
      const paper = said === 'in the frame' ? Folio.paper.replace('../', '') : Folio.paper;
      expect(layer.replace(/\s+/g, ' ')).toContain(`background: ${paper}`);
    }
    const vellum = readFileSync(join(import.meta.dir, '../../web/reader', /paintings[^)]*/.exec(Folio.mottle)![0]));
    expect(await new Bun.Image(new Uint8Array(vellum)).metadata()).toMatchObject({ width: 200, height: 200 });
    expect(vellum.length).toBeLessThan(12000);
  });
  it('prints every plate the books show in the book\'s ink, one bit, its paper clear', () => {
    const plates = EncyclopediaPlates.of(book.chapters);
    expect(plates.length).toBeGreaterThan(300);
    const root = join(import.meta.dir, '../../web/reader');
    expect(plates.filter(p => !existsSync(join(root, EncyclopediaPlates.ink(p))))).toEqual([]);
    for (const p of [plates[0]!, plates.find(x => x.startsWith('plants/'))!]) {
      expect(palette(join(root, EncyclopediaPlates.ink(p)))[1]).toBe(Folio.ink.plate);
    }
  });
  it('sets the books\' theme once, for every page of them, and the Spectrum\'s dress over it', () => {
    const now = { size: 'usual', rolls: 'shown', render: 'painted' } as const;
    for (const at of ['books', 'book:players', 'callings', 'calling:warrior', 'peoples']) {
      expect([at, BookPages.page(at, {}, now, true).hints.theme]).toEqual([at, 'books']);
    }
    expect(BookPages.page('books', {}, { ...now, render: 'spectrum' }).hints.theme).toBe('spectrum');
  });
});
