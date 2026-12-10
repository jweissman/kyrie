import type { Catalog, Figure } from './protocol';
import type { CreationEntry } from './creation-flow';
import { CreationEntries } from './creation-entries';
import { CreationPerks } from './creation-perks';
import { OpeningPages, type EnginePage, type PageRow, type Settings } from './opening-pages';

// A page of the encyclopedia in the frame (BookPages.page): a calling's, a people's or a perk's, its figure by its
// name, its line in play, and its page a page deep (CreationEntries: a calling's statbox, its levels, its account and
// its ways, OR-2513; a people's six, what it is born with and its account, as creation's book draws it).
export interface BookLeaf { figure?: Figure; play?: string; entry: CreationEntry }
// A chapter the book opens in the frame: its things, each by its name, its line and its page.
interface Item { id: string; name: string; line: string; figure?: Figure; entry: CreationEntry | undefined }
interface Chapter { name: string; line: string; items: Item[] }
// The encyclopedia brought back subtly (the owner, 29 November: "We could bring back the encyclopedia _subtly_ -- no
// more than a book link from the title page and nice entrypoint into it which gives you clear entrypoints. Four big
// cards: wonders, ancestries, classes, perks"; OR-2514): the title's quiet book link is a row of the engine's with its
// own act (OpeningPages.book, never one of the title's four), and what it opens is the engine's pages, drawn by every
// client in the one frame: the four cards; the callings, the ancestries and the perks, each a chapter of its things
// and each thing's page a page deep, from the catalog the game plays from (OR-2901: the ancestries and the perks had
// opened apart, and a reader moved between two kinds of page). The wonders, which the catalog of a life's making does
// not hold, open their chapter of the encyclopedia apart, as Options' encyclopedia does. In play nothing changes: the
// encyclopedia stays unearned until a library is stood in (compactification).
export class BookPages {
  // Where in the book a page stands: the four, a chapter, a thing's own (calling:<id>, peoples:<id>, perks:<id>).
  static readonly four = 'four';
  static readonly callings = 'callings';
  static readonly framed: readonly string[] = ['callings', 'peoples', 'perks'];
  static at(id: string, chapter = BookPages.callings): string {
    return chapter === BookPages.callings ? `calling:${id}` : `${chapter}:${id}`;
  }
  static readonly heading = 'The Encyclopedia of Imbar';
  // The four, in the owner's order, each by its words and what it is for; three open their chapters here.
  // Each by its part's drawn emblem (EncyclopediaParts: the ontology's wonder, life, calling and perk; OR-7171).
  private static readonly chapters: [string, string, string, string][] = [
    ['wonders', 'Wonders', 'The singular things of Imbar: instruments, engines, strange lights and weathers, and relics.',
      'ontology:wonder'],
    ['peoples', 'Ancestries', 'Who lives in Imbar, and what each people is like to be born among.', 'ontology:life'],
    ['callings', 'Callings', 'What a person is trained to: each calling\'s statbox and levels, and who takes it up.',
      'ontology:calling'],
    ['perks', 'Perks', 'The gift a life begins with, and the feats a calling offers as it goes on.', 'ontology:perk']];
  static page(at: string, catalog: Catalog | undefined, now: Settings): EnginePage {
    const hints = { backdrop: 'dark' as const, theme: OpeningPages.theme(now) ?? 'folio' as const };
    const [key, id] = BookPages.split(at), chapter = key ? BookPages.chapter(key, catalog) : undefined;
    if (key && chapter && id !== undefined) {
      const page = BookPages.leaf(key, id, chapter);
      if (page) { return { ...page, hints }; }
    }
    if (key && chapter && id === undefined) { return { ...BookPages.list(key, chapter), hints }; }
    return { ...BookPages.cards(catalog), hints: { ...hints, present: 'cards' } };
  }
  // A place in the book as its chapter and its thing: "calling:mage" is the callings' mage; "peoples" the chapter.
  private static split(at: string): [string | undefined, string | undefined] {
    const cut = at.indexOf(':'), head = cut < 0 ? at : at.slice(0, cut), id = cut < 0 ? undefined : at.slice(cut + 1);
    const key = head === 'calling' ? BookPages.callings : head;
    return BookPages.framed.includes(key) ? [key, id] : [undefined, undefined];
  }
  // A chapter's things, from the catalog: the callings by their figures; the ancestries and the perks by their lines.
  private static chapter(key: string, catalog: Catalog | undefined): Chapter {
    const callings = catalog?.callings ?? [];
    if (key === 'peoples') {
      return { name: 'Ancestries', line: 'Who lives in Imbar, and what each people is like to be born among.',
        items: (catalog?.ancestries ?? []).map(a => ({ id: a.id, name: a.name, line: a.line,
          entry: CreationEntries.people(a, callings) })) };
    }
    if (key === 'perks') {
      return { name: 'Perks', line: 'The gift a life begins with: one of each of the Atlas\'s five families.',
        items: (catalog?.perks ?? []).map(p => ({ id: p.id, name: p.name, line: p.line,
          entry: BookPages.perk(p) })) };
    }
    return { name: 'Callings', line: 'What a person is trained to: the calling they fight and travel by.',
      items: callings.map(c => ({ id: c.id, name: c.name, line: c.line, ...c.figure ? { figure: c.figure } : {},
        entry: CreationEntries.calling(c) })) };
  }
  // A perk's page: what it is and what it buys, in creation's words (CreationPerks.said), and its family by what it is
  // about.
  private static perk(p: Catalog['perks'][number]): CreationEntry {
    const family = CreationPerks.about[p.family as keyof typeof CreationPerks.about] ?? p.family;
    return { rules: [], facts: [['Family', family]], text: [{ text: CreationPerks.said(p) }] };
  }
  // The four cards, then the rest of the book (apart), and back to the title.
  private static cards(catalog: Catalog | undefined): Omit<EnginePage, 'hints'> {
    const rows: PageRow[] = BookPages.chapters.map(([id, label, say, emblem]) => BookPages.card(catalog,
      { id, label, say, emblem }));
    return { id: 'book', ask: BookPages.heading, chosen: rows[0]!.id, back: 'back',
      line: 'A reference for travellers: what anyone might read of Imbar.',
      rows: [...rows, { id: 'rest', label: 'The rest of the book', said: 'The rest of the book, opens apart',
        act: { kind: 'read', href: 'encyclopedia/index.html' } },
      { id: 'back', label: 'Back', glyph: 'back', act: { kind: 'title' } }] };
  }
  // One of the four: a chapter opened here, by how many things it holds (the callings by their figures), or one
  // opened apart.
  private static card(catalog: Catalog | undefined,
    c: { id: string; label: string; say: string; emblem: string }): PageRow {
    const { id, label, say, emblem } = c, base = { id, label, say, emblem, group: 'Where to begin' };
    if (!BookPages.framed.includes(id)) {
      return { ...base, act: { kind: 'read', href: `encyclopedia/${id}.html` }, said: `${label}, opens apart` };
    }
    const items = BookPages.chapter(id, catalog).items;
    return { ...base, act: { kind: 'book', at: id },
      ...items.length ? { aside: `${items.length} ${label.toLowerCase()}` } : {},
      ...id === BookPages.callings ? { figures: items.flatMap(x => x.figure ? [x.figure] : []) } : {} };
  }
  // A chapter's things, each by its figure or its line, opening its page.
  private static list(key: string, chapter: Chapter): Omit<EnginePage, 'hints'> {
    const rows: PageRow[] = chapter.items.map(c => ({ id: c.id, label: c.name, aside: c.line,
      act: { kind: 'book', at: BookPages.at(c.id, key) }, ...c.figure ? { figure: c.figure } : {} }));
    return { id: 'book', ask: chapter.name, chosen: rows[0]?.id ?? 'back', back: 'back', line: chapter.line,
      // Before the engine has given the catalog (it comes as the page starts), the page says it waits.
      ...rows.length ? {} : { waits: 'Wait a moment: the book is being opened.' },
      rows: [...rows, { id: 'back', label: 'Where to begin', glyph: 'back', act: { kind: 'book', at: BookPages.four } }] };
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
