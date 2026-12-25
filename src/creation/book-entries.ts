import type { EnginePage, PageRow } from './opening-pages';
import type { CreationEntry } from './creation-flow';
import type { BookLeaf } from './book-pages';
import { Books, type BookChapter, type BookData, type BookEntry, type BookSection } from '../presentation/books';
import { Identity } from '../presentation/identity';
import { BookFeats } from '../presentation/book-feats';
import { BookGathering } from '../presentation/book-gathering';
import { SourceLinks, type Authoring } from '../presentation/source-links';
import { BookPeek } from '../presentation/book-peek';

// Where an entry stands in the book: its chapter, its section and its place among the section's entries.
interface Placed { entry: BookEntry; chapter: BookChapter; section: BookSection; at: number }
// Every chapter, section and entry of the encyclopedia a page of the frame (OR-8504; the owner, 13 December: "you
// still can't see an individual entity's entries"): a subject its sections as cards, a section its groups as cards and
// its entries as rows, and every entry its own page, a page deep (what it is, its plate, its words, what it does in
// play), the entries either side of it, the entries it names (the wandering the owner keeps, as cross-links), and the
// way back to its section. Read from the book's content (BookData, encyclopedia/book.js), by the anchors the pages of
// play link with (entry:species-rat), so that whatever play names opens its own page.
export class BookEntries {
  static chapter(id: string): string { return `chapter:${id}`; }
  static entry(id: string): string { return `entry:${id}`; }
  // The page a place in the book names (chapter:, section:, entry:), or none where the book holds no such place.
  // authoring: where the author's checkout is, given only where its sources are asked to be shown (OR-9994).
  static page(at: string, book: BookData | undefined, authoring?: Authoring): Omit<EnginePage, 'hints'> | undefined {
    const [, kind, id] = /^(chapter|section|entry):(.+)$/.exec(at) ?? [];
    if (!kind || !id) { return undefined; }
    if (!book) { return BookEntries.waiting(); }
    if (kind === 'chapter') {
      const c = book.chapters.find(x => x.id === id);
      return c && BookEntries.subject(c);
    }
    const index = BookEntries.index(book);
    if (kind === 'section') {
      const s = index.sections.get(id);
      return s && BookEntries.section(s.section, s.chapter, s.parent);
    }
    const placed = index.entries.get(id) ?? BookEntries.base(id, index.entries);
    return placed ? BookEntries.leaf(placed, index.entries, authoring) : BookEntries.untold();
  }
  // A thing filed under its kind (a fine longsword under the longsword, OR-7783's variants): the entry the id names
  // with its first words let go, one at a time.
  private static base(id: string, all: Map<string, Placed>): Placed | undefined {
    const [family, ...words] = id.split('-');
    for (let i = 1; i < words.length; i++) {
      const found = all.get([family, ...words.slice(i)].join('-'));
      if (found) { return found; }
    }
    return undefined;
  }
  // What the book does not tell of, said plainly, with the way back: never a page that pretends.
  private static untold(): Omit<EnginePage, 'hints'> {
    return { id: 'book', ask: Identity.books, chosen: 'back', back: 'back',
      line: 'The book does not tell of it.', rows: [{ id: 'back', label: 'The books', act: { kind: 'book', at: 'books' } }] };
  }
  private static waiting(): Omit<EnginePage, 'hints'> {
    return { id: 'book', ask: Identity.books, chosen: 'back', back: 'back',
      waits: 'Wait a moment: the book is being opened.',
      rows: [{ id: 'back', label: 'The books', act: { kind: 'book', at: 'books' } }] };
  }
  // Every entry and section by its anchor, the first of each kept (worked out again a page, a walk of some two
  // thousand entries, well under a millisecond: no memo of its own, OR-8504).
  private static index(book: BookData) {
    const entries = new Map<string, Placed>(), sections = new Map<string, { section: BookSection;
      chapter: BookChapter; parent?: BookSection }>();
    for (const c of book.chapters) { BookEntries.walk(c, c.sections, { entries, sections }); }
    return { entries, sections };
  }
  private static walk(chapter: BookChapter, ss: readonly BookSection[], into: { entries: Map<string, Placed>;
    sections: Map<string, { section: BookSection; chapter: BookChapter; parent?: BookSection }> },
  parent?: BookSection) {
    for (const s of ss) {
      if (!into.sections.has(s.id)) { into.sections.set(s.id, { section: s, chapter, ...parent ? { parent } : {} }); }
      (s.entries ?? []).forEach((entry, at) => {
        const had = into.entries.get(entry.id)?.entry;
        if (BookPeek.fuller(had, entry) !== had) { into.entries.set(entry.id, { entry, chapter, section: s, at }); }
      });
      BookEntries.walk(chapter, s.sections ?? [], into, s);
    }
  }
  // How many entries a subject holds, where the book's content has come.
  static held(chapter: string, book: BookData | undefined): number {
    const c = book?.chapters.find(x => x.id === chapter);
    return c ? c.sections.reduce((n, s) => n + BookEntries.count(s), 0) : 0;
  }
  // How many entries a section holds, all the way down.
  private static count(s: BookSection): number {
    return (s.entries?.length ?? 0) + (s.sections ?? []).reduce((n, x) => n + BookEntries.count(x), 0);
  }
  // A section's card: its emblem, its name, its first words, how many entries it holds.
  private static card(s: BookSection, group: string): PageRow {
    const n = BookEntries.count(s);
    return { id: s.id, label: s.title, group, act: { kind: 'book', at: `section:${s.id}` },
      ...s.category ? { emblem: s.category } : {}, ...s.intro?.[0] ? { say: s.intro[0] } : {},
      aside: `${n} ${n === 1 ? 'entry' : 'entries'}` };
  }
  // A subject: its sections as cards (where one section is the whole subject, its groups), back to its book.
  private static subject(c: BookChapter): Omit<EnginePage, 'hints'> {
    // A section under the subject's own name stands for the subject (OR-8552, as the book's index sets it): its groups
    // are the subject's cards (the creatures' orders), and its entries the subject's own rows (the callings, each a
    // press from the subject, never a card more to pass through).
    const own = c.sections.find(s => s.title === c.title);
    const sections = c.sections.flatMap(s => s === own ? s.sections ?? [] : [s]);
    const cards = sections.map(s => BookEntries.card(s, 'Sections')), book = Books.book(c.id);
    const members = BookEntries.members(own?.entries ?? []);
    // Its entrance gathers what it holds (OR-9723): its counts, its largest groups, where its kinds are met, a plate,
    // the subject's own opening plate where it has one (OR-10941).
    const gathered = BookGathering.of(c), plate = c.opening ? undefined : gathered.plates[0]?.plate;
    return { id: 'book', ask: c.title, chosen: (members[0] ?? cards[0])?.id ?? 'back', back: 'back',
      line: Books.subject(c.id)?.line ?? c.lede[0] ?? '',
      ...gathered.facts.length ? { leaf: { entry: { facts: gathered.facts, rules: [], text: c.lede.slice(0, 1)
        .map(text => ({ text })) }, ...plate ? { plate } : {}, ...c.opening ? { opening: c.opening } : {} } } : {},
      rows: [...cards, ...members, { id: 'back', label: book?.title ?? 'The books',
        act: { kind: 'book', at: book ? `book:${book.id}` : 'books' } }] };
  }
  // A section's entries as rows, each by its name and what it is, to its own page.
  private static members(entries: readonly BookEntry[]): PageRow[] {
    return entries.map(e => ({ id: e.id, label: e.title, act: { kind: 'book', at: BookEntries.entry(e.id) },
      ...e.kind ? { aside: e.kind } : {} }));
  }
  // A section under its subject's own name, which stands for the subject.
  private static lifted(s: BookSection, c: BookChapter): boolean { return s.title === c.title; }
  // A section: its groups as cards, then its entries as rows, each by its kind; back to where it stands.
  private static section(s: BookSection, c: BookChapter, parent?: BookSection): Omit<EnginePage, 'hints'> {
    const groups = (s.sections ?? []).map(x => BookEntries.card(x, 'Groups'));
    const entries = BookEntries.members(s.entries ?? []);
    const up = parent && !BookEntries.lifted(parent, c) ? { label: parent.title, at: `section:${parent.id}` }
      : { label: c.title, at: `chapter:${c.id}` };
    return { id: 'book', ask: s.title, chosen: (groups[0] ?? entries[0])?.id ?? 'back', back: 'back',
      ...s.intro?.[0] ? { line: s.intro[0] } : {},
      rows: [...groups, ...entries, { id: 'back', label: up.label, act: { kind: 'book', at: up.at } }] };
  }
  // An entry's own page: its leaf, the entries either side, those it names, and its section.
  private static leaf(p: Placed, all: Map<string, Placed>, authoring?: Authoring): Omit<EnginePage, 'hints'> {
    const e = p.entry, list = p.section.entries ?? [];
    // Each its head besides (BookPeek, OR-9990), the peek a hovered row shows, as a wikilink's in the book apart.
    const named: PageRow[] = (e.refs ?? []).flatMap(id => all.get(id) ? [BookEntries.named(e, all.get(id)!.entry)] : [])
      // A creature's feats first (OR-9725), then what it names besides.
      .sort((a, b) => Number(a.group !== BookFeats.feats) - Number(b.group !== BookFeats.feats));
    return { id: 'book', ask: e.title, chosen: named[0]?.id ?? (list.length > 1 ? 'next' : 'back'), back: 'back',
      leaf: BookEntries.leafOf(e, authoring),
      rows: [...named, ...BookEntries.source(e, authoring), ...BookEntries.turn(p, 1), ...BookEntries.turn(p, -1),
        BookEntries.lifted(p.section, p.chapter)
          ? { id: 'back', label: p.chapter.title, act: { kind: 'book', at: BookEntries.chapter(p.chapter.id) } }
          : { id: 'back', label: p.section.title, act: { kind: 'book', at: `section:${p.section.id}` } }] };
  }
  private static named(from: BookEntry, to: BookEntry): PageRow {
    const say = BookPeek.said(BookPeek.of(to));
    return { id: `see:${to.id}`, label: to.title, group: BookFeats.head(from.id, to.id),
      act: { kind: 'book', at: BookEntries.entry(to.id) }, ...say ? { say } : {} };
  }
  // The entry either side of one in its section, by its name.
  private static turn(p: Placed, by: 1 | -1): PageRow[] {
    const list = p.section.entries ?? [];
    const other = list.length > 1 ? list[(p.at + by + list.length) % list.length] : undefined;
    return other ? [{ id: by > 0 ? 'next' : 'before', label: `${by > 0 ? 'Next' : 'Before'}: ${other.title}`,
      act: { kind: 'book', at: BookEntries.entry(other.id) } }] : [];
  }
  // An author's way to the line an entry is read from (OR-9994, the owner's rope-works): a row that opens it in the
  // editor, where the author's server says where the checkout is and Options shows the sources; else none.
  static source(e: BookEntry, authoring?: Authoring): PageRow[] {
    return authoring && e.origin ? [{ id: 'source', label: `Source: ${SourceLinks.label(e.origin)}`,
      said: `Open ${e.origin.file}, line ${e.origin.line}, in the editor`,
      act: { kind: 'read', href: SourceLinks.href(e.origin, authoring) } }] : [];
  }
  // What the page draws of an entry: its words, its parts under their heads, its facts and what it does in play; and
  // for an author, where each of its rules is read from.
  static leafOf(e: BookEntry, authoring?: Authoring): BookLeaf {
    const entry: CreationEntry = { facts: e.facts ?? [], rules: e.rules ?? [],
      text: [...[...e.seen ?? [], ...e.text ?? []].map(text => ({ text })),
        ...(e.parts ?? []).map(([heading, text]) => ({ heading, text }))] };
    return { entry, ...e.kind ? { kind: e.kind } : {}, ...e.category ? { emblem: e.category } : {},
      ...e.plate ? { plate: e.plate } : {}, ...e.figure ? { figure: e.figure } : {},
      ...authoring && e.rulesFrom
        ? { rulesFrom: e.rulesFrom.map(o => o ? SourceLinks.href(o, authoring) : null) } : {} };
  }
}
