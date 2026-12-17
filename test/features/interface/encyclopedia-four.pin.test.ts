import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OpeningPages } from '../../../src/creation/opening-pages';
import { BookPages } from '../../../src/creation/book-pages';
import { Books, type BookData } from '../../../src/presentation/books';
import { TitlePage } from '../../../web/reader/title-page';
import { BookPage } from '../../../web/reader/book-page';
import { PageActs } from '../../../web/reader/page-acts';
import { ZxPages } from '../../../web/reader/spectrum/zx-pages';
import { Creation } from '../../../web/engine/creation';
import { CanonVocabulary } from '../../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../../src/item-catalog';
import { Handbooks } from '../../../src/handbook/handbooks';
import { Encyclopedia } from '../../../src/handbook/encyclopedia';
import { EncyclopediaHtml } from '../../../src/handbook/encyclopedia-html';
import { EncyclopediaData } from '../../../src/handbook/encyclopedia-data';
import type { ReaderApp } from '../../../web/reader/reader-app';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The encyclopedia, brought back subtly
// (the owner, 29 November: "We could bring back the encyclopedia _subtly_ -- no more than a book link from the title
// page and nice entrypoint into it which gives you clear entrypoints. Four big cards: wonders, ancestries, classes,
// perks"; OR-2514). The title's book is a row of the engine's with its own act (OpeningPages.book), a mark on its rail
// (the owner, 30 November, night, OR-4850), never one of its rows; what it opens is the engine's pages (BookPages),
// drawn by both of the page's clients: since the owner's ask of 13 December (OR-8503), the question which book, a
// book's subjects as cards, the callings, and each calling's page a page deep. In play nothing changes: it is
// unearned until a library.
const catalog = Creation.catalog();
const settings = (render: 'painted' | 'spectrum') => ({ size: 'usual', rolls: 'shown', render }) as const;
const app = (book: string, render: 'painted' | 'spectrum' = 'painted', bookData?: BookData) => {
  const did: string[] = [];
  return { did, state: { phase: 'book', book, catalog, options: settings(render), bookData },
    props: { query: new URLSearchParams() }, setState: (p: { phase?: string; book?: string }) => {
      did.push([p.phase, p.book].filter(Boolean).join(' '));
    }, opening: { kept: () => undefined, way: () => undefined, title: () => { did.push('title'); } } } as unknown as
    ReaderApp & { did: string[] };
};
describe('Interface › The encyclopedia, brought back subtly', () => {
  it('is a book on the title\'s rail, the engine\'s row with its own act, beside Options and never one of the rows', () => {
    const page = OpeningPages.title();
    expect(page.rail).toContainEqual({ id: 'encyclopedia', label: 'The encyclopedia', glyph: 'the_book',
      said: 'The encyclopedia: which book', act: { kind: 'read', href: 'encyclopedia/index.html' } });
    expect(page.rows.map(r => r.id)).not.toContain('encyclopedia');
    const html = renderToStaticMarkup(createElement(TitlePage.View, { app: app('books') }));
    // A mark at the corner (OR-4850: "just a book icon by itself, down near the Rail"): its emblem, its words said.
    expect(html).toMatch(new RegExp('<button type="button" class="rail-mark title-mark" data-control="title-mark" '
      + 'data-action="encyclopedia"[^>]*aria-label="The encyclopedia: which book"[^>]*><svg class="rail-glyph"'));
    // The Spectrum draws the same row in its console line, by its emblem, and both send its act.
    const painted = app('books'), zx = app('books', 'spectrum'), book = page.rail!.find(r => r.id === 'encyclopedia')!;
    // Opened apart, the one encyclopedia's front door (the owner, 14 December: its rail, its chapters at once).
    const opened: string[] = [], was = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = { open: (href: string) => { opened.push(href); return null; } };
    try { PageActs.take(painted, book)(); } finally { (globalThis as { window?: unknown }).window = was; }
    expect(ZxPages.title(zx).rail!.map(m => m.id)).toContain('encyclopedia');
    expect([painted.did, opened]).toEqual([[], ['encyclopedia/index.html']]);
    // Not on how a new game begins, nor on Quit's page.
    expect(OpeningPages.begin().rail).toBeUndefined();
    expect(OpeningPages.closed(false).rail).toBeUndefined();
  });
  // OR-8503 (the owner, 13 December: "when you enter, we ask which book are you after (maybe we gate the dmg
  // _slightly_ …) then bring you in, where you can navigate the various subjects as card selection").
  it('asks which book first, the referee\'s guide once a life has gone past its first few scenes, in both clients', () => {
    const fresh = BookPages.page('books', { catalog }, settings('painted'));
    expect(fresh.ask).toBe('Which book are you after?');
    expect(fresh.hints.present).toBe('cards');
    expect(fresh.rows.filter(r => r.group).map(r => [r.id, r.label])).toEqual([['players', 'The Player’s Handbook'],
      ['bestiary', 'The Bestiary']]);
    expect(fresh.line).toBe('The Referee’s Guide opens once a life has gone past its first few scenes.');
    expect(BookPages.page('book:referee', { catalog }, settings('painted')).ask).toBe('Which book are you after?');
    const seasoned = BookPages.page('books', { catalog }, settings('painted'), true);
    expect(seasoned.rows.filter(r => r.group).map(r => r.act)).toEqual(['players', 'bestiary', 'referee']
      .map(id => ({ kind: 'book', at: `book:${id}` })));
    expect(Books.past(Books.scenes - 1)).toBe(false);
    expect(Books.past(Books.scenes)).toBe(true);
    const html = renderToStaticMarkup(createElement(BookPage.View, { app: app('books') }));
    expect([...html.matchAll(/class="book-card"[^>]*data-action="(\w+)"/g)].map(m => m[1])).toEqual(['players',
      'bestiary']);
    expect([...html.matchAll(/<img class="book-card-emblem" src="paintings\/emblems\/ontology\/(\w+)\.webp"/g)]
      .map(m => m[1])).toEqual(['calling', 'animal']);
    expect(html).toContain('data-theme="folio" data-books=""');
    const zx = ZxPages.book(app('books', 'spectrum'));
    expect(zx.rows.map(r => r.id)).toEqual(fresh.rows.map(r => r.id));
  });
  it('sets out a book\'s subjects as cards, most urgent first, each opened here, and back to the books', () => {
    const page = BookPages.page('book:players', { catalog }, settings('painted'));
    const cards = page.rows.filter(r => r.group);
    expect(cards.map(r => r.id)).toEqual(Books.byId('players')!.chapters);
    expect(cards.find(r => r.id === 'callings')!.act).toEqual({ kind: 'book', at: 'callings' });
    expect(cards.find(r => r.id === 'conditions')!.act).toEqual({ kind: 'book', at: 'chapter:conditions' });
    expect(cards.find(r => r.id === 'callings')!.figures!.length).toBe(catalog.callings.filter(c => c.figure).length);
    expect(page.rows.find(r => r.id === page.back)!.act).toEqual({ kind: 'book', at: 'books' });
    expect(BookPages.page('peoples', { catalog }, settings('painted')).rows.at(-1)!.act)
      .toEqual({ kind: 'book', at: 'book:players' });
    // The book apart opens the same way: the question, then a book's subjects as cards.
    const book = new Encyclopedia(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon), []);
    const site = new EncyclopediaHtml(book);
    expect([...site.landing().matchAll(/<a class="card big" href="(\w+)\.html" data-book/g)].map(m => m[1]))
      .toEqual(['players', 'bestiary', 'referee']);
    expect([...site.bookPage(Books.byId('players')!).matchAll(/<a class="card big" href="(\w+)\.html" data-chapter/g)]
      .map(m => m[1])).toEqual(Books.byId('players')!.chapters);
    expect(site.chapter(book.chapters.find(c => c.id === 'perks')!)).toContain('id="trait-far-seeing"');
    expect(site.chapter(book.chapters.find(c => c.id === 'wonders')!)).toContain('id="wonder-celestial-observatory"');
  });
  // OR-2901: a reader moves through one kind of page. The ancestries and the perks, each a chapter of its things
  // and each thing's page a page deep, the pages either side and the way back to the chapter.
  it('opens the ancestries and the perks in the frame, each a chapter and each thing a page', () => {
    for (const [chapter, all] of [['peoples', catalog.ancestries], ['perks', catalog.perks]] as const) {
      const list = BookPages.page(chapter, { catalog }, settings('painted'));
      expect(list.rows.filter(r => r.id !== 'back').map(r => r.id)).toEqual(all.map(x => x.id));
      const first = list.rows[0]!, at = (first.act as { at: string }).at;
      expect(at).toBe(`${chapter}:${all[0]!.id}`);
      const leaf = BookPages.page(at, { catalog }, settings('painted'));
      expect(leaf.ask).toBe(all[0]!.name);
      expect(leaf.leaf?.entry).toBeDefined();
      expect(leaf.rows.map(r => r.id)).toEqual(['next', 'before', 'back']);
      expect(leaf.rows.at(-1)!.act).toEqual({ kind: 'book', at: chapter });
    }
    const elf = BookPages.page('peoples:elf', { catalog }, settings('painted'));
    expect(elf.leaf!.entry.scores).toBeDefined();
    const html = renderToStaticMarkup(createElement(BookPage.View, { app: app('peoples:elf') }));
    expect(html).toContain('data-region="gives"');
  });
  it('opens Wonders and each wonder in the frame, drawn by both clients', () => {
    const handbooks = new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon);
    const encyclopedia = new Encyclopedia(handbooks, []);
    const bookData = new EncyclopediaData(encyclopedia).data();
    const referee = BookPages.page('book:referee', { catalog, book: bookData }, settings('painted'), true);
    expect(referee.rows.find(r => r.id === 'wonders')!.act).toEqual({ kind: 'book', at: 'chapter:wonders' });

    const list = BookPages.page('chapter:wonders', { catalog, book: bookData }, settings('painted'), true);
    expect(list.ask).toBe('Wonders');
    const first = list.rows.find(r => r.act.kind === 'book' && r.act.at.startsWith('section:'))!;
    const section = BookPages.page((first.act as { kind: 'book'; at: string }).at,
      { catalog, book: bookData }, settings('painted'), true);
    const wonder = section.rows.find(r => r.act.kind === 'book' && r.act.at.startsWith('entry:wonder-'))!;
    const at = (wonder.act as { kind: 'book'; at: string }).at;
    const leaf = BookPages.page(at, { catalog, book: bookData }, settings('painted'), true);
    const words = leaf.leaf?.entry.text ?? [];
    expect([leaf.ask, words.length]).toEqual([wonder.label, expect.any(Number)]);
    expect(words.length).toBeGreaterThan(0);
    expect(renderToStaticMarkup(createElement(BookPage.View, { app: app(at, 'painted', bookData) })))
      .toContain('data-region="leaf"');
    expect(ZxPages.book(app(at, 'spectrum', bookData)).lines.length).toBeGreaterThan(0);
  });
  it('gives each calling its page a page deep in the frame, drawn by both clients', () => {
    const list = BookPages.page('callings', { catalog }, settings('painted'));
    expect(list.rows.slice(0, -1).map(r => r.act)).toEqual(catalog.callings.map(c => ({ kind: 'book',
      at: `calling:${c.id}` })));
    for (const c of catalog.callings) {
      const page = BookPages.page(`calling:${c.id}`, { catalog }, settings('painted'));
      expect([c.id, page.ask, !!page.leaf?.entry.statbox, (page.leaf?.entry.levels?.length ?? 0) > 0]).toEqual(
        [c.id, c.name, true, true]);
      const html = renderToStaticMarkup(createElement(BookPage.View, { app: app(`calling:${c.id}`) }));
      expect(html).toContain('data-region="statbox"');
      expect((html.match(/<tr data-level="\d+"/g) ?? []).length).toBe(page.leaf!.entry.levels!.length);
      const zx = ZxPages.book(app(`calling:${c.id}`, 'spectrum'));
      expect(zx.lines.some(l => l.text.startsWith('Hit die: d'))).toBe(true);
      expect(zx.lines.filter(l => l.text.startsWith('Level ')).length).toBe(page.leaf!.entry.levels!.length);
      // Its way back is all the callings, Escape's in both.
      expect(page.rows.find(r => r.id === page.back)!.act).toEqual({ kind: 'book', at: 'callings' });
      expect(typeof zx.back).toBe('function');
    }
  });
  it('changes nothing in play: the encyclopedia stays unearned there until a library is stood in', () => {
    const now = { size: 'usual', rolls: 'shown' } as const;
    expect(OpeningPages.options(now, true).rows.map(r => r.id)).not.toContain('encyclopedia');
    expect(OpeningPages.options(now, true, true).rows.map(r => r.id)).toContain('encyclopedia');
    expect(OpeningPages.options(now, true).rail).toBeUndefined();
  });
});
