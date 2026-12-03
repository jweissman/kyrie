import type { Catalog, Figure } from './protocol';
import type { CreationEntry } from './creation-flow';
import { CreationEntries } from './creation-entries';
import { OpeningPages, type EnginePage, type PageRow, type Settings } from './opening-pages';

// A page of the encyclopedia in the frame (BookPages.page): the calling's, its figure by its name, its line in play,
// and its page a page deep (CreationEntries.calling: its statbox, its levels, its account and its ways; OR-2513).
export interface BookLeaf { figure?: Figure; play?: string; entry: CreationEntry }

// The encyclopedia brought back subtly (the owner, 29 November: "We could bring back the encyclopedia _subtly_ -- no
// more than a book link from the title page and nice entrypoint into it which gives you clear entrypoints. Four big
// cards: wonders, ancestries, classes, perks"; OR-2514): the title's quiet book link is a row of the engine's with its
// own act (OpeningPages.book, never one of the title's four), and what it opens is the engine's pages, drawn by every
// client in the one frame: the four cards; the callings, each by its figure; and each calling's page a page deep, from
// the catalog the game plays from. The cards whose chapters are long lists (the wonders, the ancestries, the perks)
// open those chapters of the encyclopedia apart, as Options' encyclopedia does. In play nothing changes: the
// encyclopedia stays unearned until a library is stood in (compactification).
export class BookPages {
  // Where in the book a page stands: the four, the callings, a calling's own (calling:<id>).
  static readonly four = 'four';
  static readonly callings = 'callings';
  static at(id: string): string { return `calling:${id}`; }
  static readonly heading = 'The Encyclopedia of Imbar';
  // The four, in the owner's order, each by its words and what it is for; the callings' card opens their pages here.
  // Each by its part's drawn emblem (EncyclopediaParts: the ontology's wonder, life, calling and perk; OR-7171).
  private static readonly chapters: [string, string, string, string][] = [
    ['wonders', 'Wonders', 'The things of power found in Imbar, worn and wielded, and the wands and scrolls spent in the using.',
      'ontology:wonder'],
    ['peoples', 'Ancestries', 'Who lives in Imbar, and what each people is like to be born among.', 'ontology:life'],
    ['callings', 'Callings', 'What a person is trained to: each calling\'s statbox and levels, and who takes it up.',
      'ontology:calling'],
    ['perks', 'Perks', 'The gift a life begins with, and the feats a calling offers as it goes on.', 'ontology:perk']];
  static page(at: string, catalog: Catalog | undefined, now: Settings): EnginePage {
    const hints = { backdrop: 'dark' as const, theme: OpeningPages.theme(now) ?? 'folio' as const };
    const callings = catalog?.callings ?? [];
    if (at.startsWith('calling:')) {
      const page = BookPages.calling(at.slice('calling:'.length), callings);
      if (page) { return { ...page, hints }; }
    }
    if (at === BookPages.callings) { return { ...BookPages.list(callings), hints }; }
    return { ...BookPages.cards(callings), hints: { ...hints, present: 'cards' } };
  }
  // The four cards, then the rest of the book (apart), and back to the title.
  private static cards(callings: Catalog['callings']): Omit<EnginePage, 'hints'> {
    const rows: PageRow[] = BookPages.chapters.map(([id, label, say, emblem]) => ({ id, label, say, emblem,
      group: 'Where to begin',
      ...id === BookPages.callings ? { act: { kind: 'book', at: BookPages.callings } as const,
        ...callings.length ? { aside: `${callings.length} callings` } : {}, figures: callings.flatMap(c => c.figure ? [c.figure] : []) }
        : { act: { kind: 'read', href: `encyclopedia/${id}.html` } as const, said: `${label}, opens apart` } }));
    return { id: 'book', ask: BookPages.heading, chosen: rows[0]!.id, back: 'back',
      line: 'A reference for travellers: what anyone might read of Imbar.',
      rows: [...rows, { id: 'rest', label: 'The rest of the book', said: 'The rest of the book, opens apart',
        act: { kind: 'read', href: 'encyclopedia/index.html' } },
      { id: 'back', label: 'Back', glyph: 'back', act: { kind: 'title' } }] };
  }
  // The callings, each by its figure and its short line, opening its page.
  private static list(callings: Catalog['callings']): Omit<EnginePage, 'hints'> {
    const rows: PageRow[] = callings.map(c => ({ id: c.id, label: c.name, aside: c.line,
      act: { kind: 'book', at: BookPages.at(c.id) }, ...c.figure ? { figure: c.figure } : {} }));
    return { id: 'book', ask: 'Callings', chosen: rows[0]?.id ?? 'back', back: 'back',
      line: 'What a person is trained to: the calling they fight and travel by.',
      // Before the engine has given the catalog (it comes as the page starts), the page says it waits.
      ...callings.length ? {} : { waits: 'Wait a moment: the book is being opened.' },
      rows: [...rows, { id: 'back', label: 'Where to begin', glyph: 'back', act: { kind: 'book', at: BookPages.four } }] };
  }
  // A calling's page: its leaf, the callings either side, and all the callings.
  private static calling(id: string, callings: Catalog['callings']): Omit<EnginePage, 'hints'> | undefined {
    const at = callings.findIndex(c => c.id === id), c = callings[at], entry = c && CreationEntries.calling(c);
    if (!c || !entry) { return undefined; }
    return { id: 'book', ask: c.name, chosen: 'next', back: 'back',
      leaf: { entry, play: entry.play, ...c.figure ? { figure: c.figure } : {} },
      rows: [...callings.length > 1 ? [BookPages.turn(callings, at, 1), BookPages.turn(callings, at, -1)] : [],
        { id: 'back', label: 'All the callings', glyph: 'back', act: { kind: 'book', at: BookPages.callings } }] };
  }
  // The page either side of a calling's, by its name.
  private static turn(callings: Catalog['callings'], at: number, by: 1 | -1): PageRow {
    const leaf = callings[(at + by + callings.length) % callings.length]!;
    return { id: by > 0 ? 'next' : 'before', label: `${by > 0 ? 'Next' : 'Before'}: ${leaf.name}`,
      act: { kind: 'book', at: BookPages.at(leaf.id) } };
  }
}
