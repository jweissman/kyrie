import type { Catalog, Figure } from './protocol';
import type { CreationEntry } from './creation-flow';
import { CreationEntries } from './creation-entries';
import { CreationPerks } from './creation-perks';
import { OpeningPages, type EnginePage, type PageRow, type Settings } from './opening-pages';
import { Books as EncyclopediaBooks, type Book, type BookData, type BookOpening } from '../presentation/books';
import { BookEntries } from './book-entries';
import { Identity } from '../presentation/identity';
import { BookFeats } from '../presentation/book-feats';
import type { Authoring } from '../presentation/source-links';

// A page of the encyclopedia in the frame (BookPages.page): a calling's, a people's or a perk's, its figure by its
// name, its line in play, and its page a page deep (CreationEntries: a calling's statbox, its levels, its account and
// its ways, OR-2513; a people's six, what it is born with and its account, as creation's book draws it).
// An entry of the book's content (BookEntries) adds what it is (kind), its category's emblem and its plate in ink.
export interface BookLeaf { figure?: Figure; play?: string; entry: CreationEntry; kind?: string; emblem?: string;
  plate?: string;
  // The plate a subject opens with, beside its words (OR-10941).
  opening?: BookOpening;
  // For an author (OR-9994): each rule's way to the line it is read from in the editor, by the rule, where it has one.
  rulesFrom?: (string | null)[] }
// What the book's pages are read from: the catalog of a life's making, and the encyclopedia's content (BookData),
// each as it has come (OR-8504).
// within: the place the books were opened over in play (EncyclopediaOverlay), which every page then offers the way
// back to as its own row, the frame's, never a control of the page's (OR-8545).
// authoring: where the author's checkout is, given only where the page is served by the author's own server and
// Options shows the sources (OR-9994): every entry then offers the way to its line.
export interface BookSources { catalog?: Catalog | undefined; book?: BookData | undefined; within?: string;
  authoring?: Authoring | undefined }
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
  static readonly heading = Identity.books;
  static readonly asks = 'Which book are you after?';
  // The books' theme, set once for every page of them; the Spectrum's dress where Options sets it (OR-2222).
  static hints(now: Settings): EnginePage['hints'] {
    return { backdrop: 'dark', theme: OpeningPages.theme(now) ?? 'books' };
  }
  // seasoned: whether a life in this browser has gone past its first few scenes (Books.past), which opens
  // the referee's guide.
  static page(at: string, from: BookSources, now: Settings, seasoned = false): EnginePage {
    const page = BookPages.inner(at, from, now, seasoned);
    const href = from.book?.trials?.[at];
    if (href && page.leaf) {
      page.rows.unshift({ id: 'trial', label: href.endsWith('&fight') ? 'Fight a trial' : 'Watch a trial fight',
        act: { kind: 'read', href } });
    }
    return from.within ? BookPages.over(page, from.within) : page;
  }
  // Over the game: the way back to the place the books were opened over, the page's way back (Escape's), last.
  private static over(page: EnginePage, place: string): EnginePage {
    return { ...page, back: 'out', rows: [...page.rows.filter(r => r.act.kind !== 'title'),
      { id: 'out', label: `Back to ${place}`, act: { kind: 'play' } }] };
  }
  // A member a life's making holds (a calling, a people, a perk), linked by its entry's anchor (entry:class-mage),
  // opens its own page as creation's book draws it (its statbox and levels, what it is born with).
  private static member(at: string, catalog: Catalog | undefined): string | undefined {
    const id = /^entry:(class|ancestry|trait)-(.+)$/.exec(at);
    if (!id || !catalog) { return undefined; }
    const [, kind, name] = id, list = kind === 'class' ? catalog.callings : kind === 'ancestry' ? catalog.ancestries
      : catalog.perks, found = list.find(x => x.id.replace(/[^a-zA-Z0-9]+/g, '-') === name);
    return found && BookPages.at(found.id, kind === 'class' ? BookPages.callings : kind === 'ancestry' ? 'peoples' : 'perks');
  }
  private static inner(asked: string, from: BookSources, now: Settings, seasoned: boolean): EnginePage {
    const at = BookPages.member(asked, from.catalog) ?? asked;
    const hints = BookPages.hints(now), book = BookPages.bookAt(at, seasoned), catalog = from.catalog;
    if (book) { return { ...BookPages.book(book, from), hints: { ...hints, present: 'cards' } }; }
    // Every subject, section and entry of the book's content its own page (OR-8504), its cards as cards.
    const entries = BookEntries.page(at, from.book, from.authoring);
    const carded = entries?.rows.some(r => r.group && !BookFeats.heads.has(r.group));
    if (entries) { return { ...entries, hints: { ...hints, ...carded
      ? { present: 'cards' as const } : {} } }; }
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
      rows: [...rows, { id: 'search', label: 'Look something up', said: 'Look something up',
        act: { kind: 'read', href: 'encyclopedia/index.html' } },
      { id: 'back', label: 'Back', act: { kind: 'title' } }] };
  }
  // A book: its subjects as cards, most urgent first, each opening its chapter here or apart; the whole book apart,
  // for wandering; and back to the question.
  private static book(b: Book, from: BookSources): Omit<EnginePage, 'hints'> {
    const rows = b.chapters.map(c => BookPages.subject(c, from));
    return { id: 'book', ask: b.title, chosen: rows[0]!.id, back: 'back', line: b.lede,
      rows: [...rows, { id: 'whole', label: 'The whole book', said: 'The whole book',
        act: { kind: 'read', href: `encyclopedia/${b.id}.html` } },
      { id: 'back', label: 'The books', act: { kind: 'book', at: BookPages.shelf } }] };
  }
  // A subject's card: its part's emblem, its words and what it is for, by how many things it holds (the callings by
  // their figures): the callings, ancestries and perks from the catalog of a life's making, the rest from the book's
  // content (BookEntries), every one opened here.
  private static subject(id: string, from: BookSources): PageRow {
    const said = EncyclopediaBooks.subject(id), label = said?.title ?? id, part = EncyclopediaBooks.part(id);
    const base = { id, label, say: said?.line ?? '', group: 'Subjects', ...part ? { emblem: part.emblem } : {} };
    if (!BookPages.framed.includes(id)) {
      const n = BookEntries.held(id, from.book);
      return { ...base, act: { kind: 'book', at: BookEntries.chapter(id) }, ...n ? { aside: `${n} entries` } : {} };
    }
    // The book's whole subject where its content has come (every people met, every perk and feat: OR-8552's "no
    // individual 'member' pages"), the members a life's making holds opening as creation's book draws them; else the
    // catalog's own chapter.
    const items = BookPages.chapter(id, from.catalog).items, n = BookEntries.held(id, from.book);
    return { ...base, act: { kind: 'book', at: n ? BookEntries.chapter(id) : id },
      ...n ? { aside: `${n} entries` } : items.length ? { aside: `${items.length} ${label.toLowerCase()}` } : {},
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
      rows: [...rows, { id: 'back', label: book?.title ?? 'The books',
        act: { kind: 'book', at: book ? BookPages.of(book.id) : BookPages.shelf } }] };
  }
  // A thing's page: its leaf, the things either side, and all of its chapter.
  private static leaf(key: string, id: string, chapter: Chapter): Omit<EnginePage, 'hints'> | undefined {
    const items = chapter.items, at = items.findIndex(c => c.id === id), c = items[at], entry = c?.entry;
    if (!c || !entry) { return undefined; }
    return { id: 'book', ask: c.name, chosen: 'next', back: 'back',
      leaf: { entry, ...entry.play ? { play: entry.play } : {}, ...c.figure ? { figure: c.figure } : {} },
      rows: [...items.length > 1 ? [BookPages.turn(key, items, at, 1), BookPages.turn(key, items, at, -1)] : [],
        { id: 'back', label: `All the ${chapter.name.toLowerCase()}`, act: { kind: 'book', at: key } }] };
  }
  // The page either side of a thing's, by its name.
  private static turn(key: string, items: Item[], at: number, by: 1 | -1): PageRow {
    const leaf = items[(at + by + items.length) % items.length]!;
    return { id: by > 0 ? 'next' : 'before', label: `${by > 0 ? 'Next' : 'Before'}: ${leaf.name}`,
      act: { kind: 'book', at: BookPages.at(leaf.id, key) } };
  }
}
