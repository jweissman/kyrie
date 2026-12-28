import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { EncyclopediaHtml } from '../../src/handbook/encyclopedia-html';
import { EncyclopediaManual } from '../../src/handbook/encyclopedia-manual';
import { Handbooks } from '../../src/handbook/handbooks';
import { HandbookPublisher } from '../../src/handbook/publish';
import { CatalogContext } from '../../src/item-catalog';

// The owner, 28 December: the encyclopedia "feels a bit heavier/sluggish/bloated". A page of 732 spells laid all of
// them out before the first was read, and one spell opened alone did so too (OR-12418). The browser lays out what is
// near the screen, and is told how tall the rest is likely to stand; every entry stays in the page, for a link or a
// find to reach.
const book = HandbookPublisher.book(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon));
const html = new EncyclopediaHtml(book);
describe('a long page of the books', () => {
  const css = EncyclopediaHtml.css, magic = html.chapter(book.chapters.find(c => c.id === 'magic')!);
  it('lays out each spread and table as it nears the screen, its height told beforehand', () => {
    expect(css).toContain('.chapter-text :is(.spread, .scroll), .printed-index .letter-list { content-visibility: auto;');
    const units = [...magic.matchAll(/<div class="(?:spread|scroll)[^"]*"([^>]*)>/g)]
      .map(m => /--tall:(\d+)/.exec(m[1]!)?.[1]);
    expect(units.length).toBeGreaterThan(100);
    expect(units.filter(tall => !(Number(tall) > 0))).toEqual([]);
  });
  it('tells a spread of several entries as taller than one of its entries, and a full row than a bare one', () => {
    const entries = book.chapters.find(c => c.id === 'magic')!.sections.flatMap(s => s.sections ?? [])
      .flatMap(s => s.sections ?? []).flatMap(s => s.entries ?? []).slice(0, 4);
    expect(entries.length).toBe(4);
    expect(EncyclopediaManual.tall(entries)).toBeGreaterThan(EncyclopediaManual.tall(entries.slice(0, 1)));
    const full = EncyclopediaManual.rows([['Cantrips', 'word '.repeat(100)]]);
    expect(full).toBeGreaterThan(EncyclopediaManual.rows([['a', 'b']]));
  });
  it('lays out no chapter behind an entry asked for alone', () => {
    expect(css).toContain('.entry-asked #book { display: none; }');
    expect(html.chapter(book.chapters[0]!)).toContain("document.documentElement.classList.add('entry-asked')");
  });
});
