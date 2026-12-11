import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../src/item-catalog';
import { Canon } from '../../src/canon/canon';
import { Handbooks } from '../../src/handbook/handbooks';
import { HandbookPublisher } from '../../src/handbook/publish';
import { EncyclopediaData } from '../../src/handbook/encyclopedia-data';
import { BookEntries } from '../../src/creation/book-entries';
import { BookPages } from '../../src/creation/book-pages';
import { EncyclopediaEntry } from '../../src/ui/encyclopedia-entry';
import { Books, type BookEntry, type BookSection } from '../../src/presentation/books';

// Every entity its own entry (OR-8504; the owner, 13 December: "you still can't see an individual entity's entries"):
// every entry of the book a page of its own in the frame, read from the book's content (BookData) by the anchor a page
// of play links with; whatever play links to (a creature by its kind, a thing by its kind of item, a name in the told
// words) opens its own page; a subject, a section and an entry each a page, the way back from each one up.
const book = HandbookPublisher.book(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon));
const data = new EncyclopediaData(book).data(), now = { size: 'usual', rolls: 'shown', render: 'painted' } as const;
const all = (ss: readonly BookSection[]): BookEntry[] => ss.flatMap(s => [...s.entries ?? [],
  ...all(s.sections ?? [])]);
const opens = (id: string) => BookPages.page(BookEntries.entry(id), { book: data }, now, true).leaf;
describe('every entity its own entry', () => {
  it('gives every entry of the book a page of its own, its name, its words and the way back to its section', () => {
    const entries = data.chapters.flatMap(c => all(c.sections));
    expect(entries.length).toBeGreaterThan(2000);
    const without = entries.filter(e => !opens(e.id)).map(e => e.id);
    expect(without).toEqual([]);
    const rat = BookPages.page(BookEntries.entry('species-rat'), { book: data }, now);
    expect([rat.ask, rat.leaf?.kind, rat.leaf?.plate]).toEqual(['Rat', expect.any(String),
      'paintings/ink/animals/rat.png']);
    expect(rat.rows.find(r => r.id === rat.back)!.act).toEqual({ kind: 'book', at: expect.stringMatching(/^section:/) });
  });
  it('opens whatever play links to: every creature, every thing and every name in the told words', () => {
    const catalog = CatalogContext.canon;
    const creatures = [...Canon.catalogued].flatMap(id => EncyclopediaEntry.creature(catalog, id) ?? []);
    const things = catalog.ids.flatMap(id => EncyclopediaEntry.thing(catalog, id) ?? []);
    const names = Object.values((JSON.parse(HandbookPublisher.names(book)) as { names: Record<string, string> }).names);
    expect([creatures.length > 100, things.length > 400, names.length > 2000]).toEqual([true, true, true]);
    expect([...creatures, ...things].map(x => x.id).filter(id => !opens(id))).toEqual([]);
    expect(names.filter(id => !opens(id))).toEqual([]);
    // A thing filed under its kind opens its kind's page (a fine longsword, the longsword's).
    expect(opens('item-fine-longsword')?.entry).toBeDefined();
    // A link to nothing the book tells of says so, and never pretends.
    expect(BookPages.page(BookEntries.entry('item-nothing-at-all'), { book: data }, now).line)
      .toBe('The book does not tell of it.');
  });
  it('opens every subject in the frame: its sections as cards or its members, a section its entries, each way back one up', () => {
    for (const b of Books.books) {
      const page = BookPages.page(BookPages.of(b.id), { book: data }, now, true);
      // (The callings, ancestries and perks are read from the catalog of a life's making: encyclopedia-four.pin.)
      for (const row of page.rows.filter(r => r.group === 'Subjects' && !BookPages.framed.includes(r.id))) {
        const subject = BookPages.page((row.act as { at: string }).at, { book: data }, now, true);
        // Its sections as cards, or where one section stands for the subject, its members as rows.
        const cards = subject.rows.filter(r => r.group);
        expect([row.id, subject.rows.length > 1, cards.length ? subject.hints.present : 'rows']).toEqual([row.id, true,
          cards.length ? 'cards' : 'rows']);
      }
    }
    const beasts = BookPages.page('section:species-beast', { book: data }, now);
    expect(beasts.rows.some(r => r.id === 'species-rat')).toBe(true);
    expect(beasts.rows.at(-1)!.act).toEqual({ kind: 'book', at: expect.stringMatching(/^(section|chapter):/) });
  });
  // OR-8547: a row's label is words alone; the books draw no glyph beside a row's words.
  it('draws no glyph in a row of the books, and over the game offers the way back to the place as a row', () => {
    const pages = ['books', 'book:players', 'chapter:creatures', 'section:species-beast', 'entry:species-rat']
      .map(at => BookPages.page(at, { book: data }, now, true));
    expect(pages.flatMap(p => p.rows).filter(r => r.glyph).map(r => r.id)).toEqual([]);
    const over = BookPages.page('entry:species-rat', { book: data, within: 'the Ox and Lantern' }, now);
    expect([over.back, over.rows.at(-1)]).toEqual(['out', { id: 'out', label: 'Back to the Ox and Lantern',
      act: { kind: 'play' } }]);
  });
});
