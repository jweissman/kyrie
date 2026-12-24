import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../src/item-catalog';
import { Handbooks } from '../../src/handbook/handbooks';
import { HandbookPublisher } from '../../src/handbook/publish';
import { EncyclopediaHtml } from '../../src/handbook/encyclopedia-html';
import { EncyclopediaPlates } from '../../src/handbook/encyclopedia-plates';
import { Folio } from '../../src/handbook/folio';
import { BookEntries } from '../../src/creation/book-entries';
import { EncyclopediaData } from '../../src/handbook/encyclopedia-data';

// The plates that open the books' chapters (OR-10941, DR-379): the owner's pictures printed in the books' one ink
// (scripts/book-openings.py), each once, at the head of the chapter it shows, in the book apart and the book in the
// frame alike.
const book = HandbookPublisher.book(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon));
const openings = Object.entries(EncyclopediaPlates.openings);
const file = (from: string) => readFileSync(`web/reader/paintings/openings/${from}.png`);
describe('a chapter\'s opening plate', () => {
  it('is printed in the books\' ink on clear paper, at the size the page keeps for it, and is light to load', () => {
    for (const [chapter, o] of openings) {
      const png = file(o.from), palette = png.indexOf('PLTE');
      expect([png.readUInt32BE(16), png.readUInt32BE(20), png[24]], chapter).toEqual([o.width, o.height, 1]);
      expect(`#${png.subarray(palette + 7, palette + 10).toString('hex')}`, chapter).toBe(Folio.ink.plate.toLowerCase());
      expect(png.indexOf('tRNS'), chapter).toBeGreaterThan(0);
      expect(png.byteLength, chapter).toBeLessThan(100_000);
    }
  });
  it('stands once at the head of its one chapter, before the chapter\'s words, and says what it shows', () => {
    const html = new EncyclopediaHtml(book), data = new EncyclopediaData(book).data();
    expect(new Set(openings.map(([, o]) => o.from)).size).toBe(openings.length);
    expect(openings.map(([id]) => id).filter(id => !book.chapters.some(c => c.id === id))).toEqual([]);
    for (const c of book.chapters) {
      const page = html.chapter(c), of = EncyclopediaPlates.opening(c.id);
      const leaf = BookEntries.page(BookEntries.chapter(c.id), data)!.leaf;
      expect([c.id, page.split('<img class="opening').length - 1, leaf?.opening]).toEqual([c.id, of ? 1 : 0, of]);
      if (!of) { continue; }
      expect(of.alt.length, c.id).toBeGreaterThan(40);
      expect(page).toContain(`src="../${of.src}" alt="${of.alt}" width="${of.width}" height="${of.height}"`);
      expect(page.indexOf('<img class="opening')).toBeLessThan(page.indexOf('class="lede"'));
    }
  });
});
