import type { Catalog, Figure } from './protocol';
import type { CreationEntry } from './creation-flow';
import { CreationEntries } from './creation-entries';
import { CreationPerks } from './creation-perks';
import { OpeningPages, type EnginePage, type PageRow, type Settings } from './opening-pages';
import { Books as EncyclopediaBooks, type Book } from '../presentation/books';

// A page of the encyclopedia in the frame (BookPages.page): a calling's, a people's or a perk's, its figure by its
// name, its line in play, and its page a page deep (CreationEntries: a calling's statbox, its levels, its account and
// its ways, OR-2513; a people's six, what it is born with and its account, as creation's book draws it).
export interface BookLeaf { figure?: Figure; play?: string; entry: CreationEntry }
// A chapter the book opens in the frame: its things, each by its name, its line and its page.
interface Item { id: string; name: string; line: string; figure?: Figure; entry: CreationEntry | undefined }
interface Chapter { name: string; line: string; items: Item[] }
// The encyclopedia in the frame (OR-2514, then the owner, 13 December: "the core encyclopedia flow need to be: when you
// enter, we ask which book are you after (maybe we gate the dmg _slightly_ to 'you have played at least one game past a
// few scenes') then bring you in, where you can navigate the various subjects as card selection"; OR-8503): the title's
// quiet book link opens the question, which book, the books held up as cards (EncyclopediaBooks: the player's handbook,
// the bestiary, and the referee's guide once a life has gone past its first few scenes); a book its subjects as cards,
// most urgent first; a subject its things, and a thing its page a page deep. Every page the engine's, drawn by every
// client in the one frame, in the books' own theme (the parchment, OR-8507), set once for all of them. The subjects the
// catalog of a life's making holds (the callings, the ancestries, the perks) open here; the rest open their chapter of
// the encyclopedia apart, as the referee's guide's wonders do (OR-8440). In play nothing changes: the encyclopedia
// stays unearned until a library is stood in (compactification).
export class BookPages {
  // Where in the books a page stands: the question (books), a book (book:<id>), a subject (callings, peoples, perks),
  // a thing's own (calling:<id>, peoples:<id>, perks:<id>).
  static readonly shelf = 'books';
  static readonly callings = 'callings';
  static readonly framed: readonly string[] = ['callings', 'peoples', 'perks'];
  static at(id: string, chapter = BookPages.callings): string {
    return chapter === BookPages.callings ? `calling:${id}` : `${chapter}:${id}`;
  }
  static of(book: string): string { return `book:${book}`; }
  static readonly heading = 'The Encyclopedia of Imbar';
  static readonly asks = 'Which book are you after?';
  // The books' theme, set once for every page of them; the Spectrum's dress where Options sets it (OR-2222).
  static hints(now: Settings): EnginePage['hints'] {
    return { backdrop: 'dark', theme: OpeningPages.theme(now) ?? 'books' };
  }
  // seasoned: whether a life in this browser has gone past its first few scenes (Books.past), which opens
  // the referee's guide.
  static page(at: string, catalog: Catalog | undefined, now: Settings, seasoned = false): EnginePage {
    const hints = BookPages.hints(now), book = BookPages.bookAt(at, seasoned);
    if (book) { return { ...BookPages.book(book, catalog), hints: { ...hints, present: 'cards' } }; }
    const [key, id] = BookPages.split(at), chapter = key ? BookPages.chapter(key, catalog) : undefined;
    if (key && chapter && id !== undefined) {
      const page = BookPages.leaf(key, id, chapter);
      if (page) { return { ...page, hints }; }
    }
    if (key && chapter && id === undefined) { return { ...BookPages.list(key, chapter), hints }; }
    return { ...BookPages.question(seasoned), hints: { ...hints, present: 'cards' } };
  }
  // The book a place names (book:players), where it may be opened.
  private static bookAt(at: string, seasoned: boolean): Book | undefined {
    const id = /^book:(\w+)$/.exec(at)?.[1];
    return id ? EncyclopediaBooks.open(seasoned).find(b => b.id === id) : undefined;
  }
  // A place in the book as its chapter and its thing: "calling:mage" is the callings' mage; "peoples" the chapter.
  private static split(at: string): [string | undefined, string | undefined] {
    const cut = at.indexOf(':'), head = cut < 0 ? at : at.slice(0, cut), id = cut < 0 ? undefined : at.slice(cut + 1);
    const key = head === 'calling' ? BookPages.callings : head;
    return BookPages.framed.includes(key) ? [key, id] : [undefined, undefined];
  }
  // A chapter's things, from the catalog: the callings by their figures; the ancestries and the perks by their lines.
  private static chapter(key: string, catalog: Catalog | undefined): Chapter {
    const callings = catalog?.callings ?? [], said = EncyclopediaBooks.subject(key);
    const name = said?.title ?? key, line = said?.line ?? '';
    if (key === 'peoples') {
      return { name, line, items: (catalog?.ancestries ?? []).map(a => ({ id: a.id, name: a.name, line: a.line,
        entry: CreationEntries.people(a, callings) })) };
    }
    if (key === 'perks') {
      return { name, line, items: (catalog?.perks ?? []).map(p => ({ id: p.id, name: p.name, line: p.line,
        entry: BookPages.perk(p) })) };
    }
    return { name, line, items: callings.map(c => ({ id: c.id, name: c.name, line: c.line,
      ...c.figure ? { figure: c.figure } : {}, entry: CreationEntries.calling(c) })) };
  }
  // A perk's page: what it is and what it buys, in creation's words (CreationPerks.said), and its family by what it is
  // about.
  private static perk(p: Catalog['perks'][number]): CreationEntry {
    const family = CreationPerks.about[p.family as keyof typeof CreationPerks.about] ?? p.family;
    return { rules: [], facts: [['Family', family]], text: [{ text: CreationPerks.said(p) }] };
  }
  // The question: which book, each a card by its emblem, its words and what it holds; where the referee's guide is not
  // yet open, the line says when it opens. Then the search over the whole encyclopedia (apart), and back to the title.
  private static question(seasoned: boolean): Omit<EnginePage, 'hints'> {
    const rows: PageRow[] = EncyclopediaBooks.open(seasoned).map(b => ({ id: b.id, label: b.title, say: b.lede,
      emblem: b.emblem, group: 'The books', act: { kind: 'book', at: BookPages.of(b.id) },
      aside: b.chapters.map(c => EncyclopediaBooks.title(c)).join(' · ') }));
    return { id: 'book', ask: BookPages.asks, chosen: rows[0]!.id, back: 'back',
      line: seasoned ? 'A reference for travellers: what anyone might read of Imbar.' : EncyclopediaBooks.keptSaid,
      rows: [...rows, { id: 'search', label: 'Look something up', said: 'Look something up, opens apart',
        act: { kind: 'read', href: 'encyclopedia/index.html' } },
      { id: 'back', label: 'Back', glyph: 'back', act: { kind: 'title' } }] };
  }
  // A book: its subjects as cards, most urgent first, each opening its chapter here or apart; the whole book apart,
  // for wandering; and back to the question.
  private static book(b: Book, catalog: Catalog | undefined): Omit<EnginePage, 'hints'> {
    const rows = b.chapters.map(c => BookPages.subject(c, catalog));
    return { id: 'book', ask: b.title, chosen: rows[0]!.id, back: 'back', line: b.lede,
      rows: [...rows, { id: 'whole', label: 'The whole book', said: 'The whole book, opens apart',
        act: { kind: 'read', href: `encyclopedia/${b.id}.html` } },
      { id: 'back', label: 'The books', glyph: 'back', act: { kind: 'book', at: BookPages.shelf } }] };
  }
  // A subject's card: its part's emblem, its words and what it is for; opened here by how many things it holds (the
  // callings by their figures), or apart.
  private static subject(id: string, catalog: Catalog | undefined): PageRow {
    const said = EncyclopediaBooks.subject(id), label = said?.title ?? id, part = EncyclopediaBooks.part(id);
    const base = { id, label, say: said?.line ?? '', group: 'Subjects', ...part ? { emblem: part.emblem } : {} };
    if (!BookPages.framed.includes(id)) {
      return { ...base, act: { kind: 'read', href: `encyclopedia/${id}.html` }, said: `${label}, opens apart` };
    }
    const items = BookPages.chapter(id, catalog).items;
    return { ...base, act: { kind: 'book', at: id },
      ...items.length ? { aside: `${items.length} ${label.toLowerCase()}` } : {},
      ...id === BookPages.callings ? { figures: items.flatMap(x => x.figure ? [x.figure] : []) } : {} };
  }
  // A chapter's things, each by its figure or its line, opening its page; back to its book.
  private static list(key: string, chapter: Chapter): Omit<EnginePage, 'hints'> {
    const rows: PageRow[] = chapter.items.map(c => ({ id: c.id, label: c.name, aside: c.line,
      act: { kind: 'book', at: BookPages.at(c.id, key) }, ...c.figure ? { figure: c.figure } : {} }));
    const book = EncyclopediaBooks.book(key);
    return { id: 'book', ask: chapter.name, chosen: rows[0]?.id ?? 'back', back: 'back', line: chapter.line,
      // Before the engine has given the catalog (it comes as the page starts), the page says it waits.
      ...rows.length ? {} : { waits: 'Wait a moment: the book is being opened.' },
      rows: [...rows, { id: 'back', label: book?.title ?? 'The books', glyph: 'back',
        act: { kind: 'book', at: book ? BookPages.of(book.id) : BookPages.shelf } }] };
  }
  // A thing's page: its leaf, the things either side, and all of its chapter.
  private static leaf(key: string, id: string, chapter: Chapter): Omit<EnginePage, 'hints'> | undefined {
    const items = chapter.items, at = items.findIndex(c => c.id === id), c = items[at], entry = c?.entry;
    if (!c || !entry) { return undefined; }
    return { id: 'book', ask: c.name, chosen: 'next', back: 'back',
      leaf: { entry, ...entry.play ? { play: entry.play } : {}, ...c.figure ? { figure: c.figure } : {} },
      rows: [...items.length > 1 ? [BookPages.turn(key, items, at, 1), BookPages.turn(key, items, at, -1)] : [],
        { id: 'back', label: `All the ${chapter.name.toLowerCase()}`, glyph: 'back', act: { kind: 'book', at: key } }] };
  }
  // The page either side of a thing's, by its name.
  private static turn(key: string, items: Item[], at: number, by: 1 | -1): PageRow {
    const leaf = items[(at + by + items.length) % items.length]!;
    return { id: by > 0 ? 'next' : 'before', label: `${by > 0 ? 'Next' : 'Before'}: ${leaf.name}`,
      act: { kind: 'book', at: BookPages.at(leaf.id, key) } };
  }
}
