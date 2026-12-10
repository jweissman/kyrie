import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OpeningPages } from '../../../src/creation/opening-pages';
import { BookPages } from '../../../src/creation/book-pages';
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
import type { ReaderApp } from '../../../web/reader/reader-app';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The encyclopedia, brought back subtly
// (the owner, 29 November: "We could bring back the encyclopedia _subtly_ -- no more than a book link from the title
// page and nice entrypoint into it which gives you clear entrypoints. Four big cards: wonders, ancestries, classes,
// perks"; OR-2514). The title's book is a row of the engine's with its own act (OpeningPages.book), a mark on its rail
// (the owner, 30 November, night, OR-4850), never one of its rows; what it opens is the engine's pages (BookPages),
// drawn by both of the page's clients: the four
// cards, the callings, and each calling's page a page deep. In play nothing changes: it is unearned until a library.
const catalog = Creation.catalog();
const settings = (render: 'painted' | 'spectrum') => ({ size: 'usual', rolls: 'shown', render }) as const;
const app = (book: string, render: 'painted' | 'spectrum' = 'painted') => {
  const did: string[] = [];
  return { did, state: { phase: 'book', book, catalog, options: settings(render) },
    props: { query: new URLSearchParams() }, setState: (p: { phase?: string; book?: string }) => {
      did.push([p.phase, p.book].filter(Boolean).join(' '));
    }, opening: { kept: () => undefined, way: () => undefined, title: () => { did.push('title'); } } } as unknown as
    ReaderApp & { did: string[] };
};
describe('Interface › The encyclopedia, brought back subtly', () => {
  it('is a book on the title\'s rail, the engine\'s row with its own act, beside Options and never one of the rows', () => {
    const page = OpeningPages.title();
    expect(page.rail).toContainEqual({ id: 'encyclopedia', label: 'The encyclopedia', glyph: 'the_book',
      said: 'The encyclopedia: where to begin', act: { kind: 'book', at: 'four' } });
    expect(page.rows.map(r => r.id)).not.toContain('encyclopedia');
    const html = renderToStaticMarkup(createElement(TitlePage.View, { app: app('four') }));
    // A mark at the corner (OR-4850: "just a book icon by itself, down near the Rail"): its emblem, its words said.
    expect(html).toMatch(new RegExp('<button type="button" class="rail-mark title-mark" data-control="title-mark" '
      + 'data-action="encyclopedia"[^>]*aria-label="The encyclopedia: where to begin"[^>]*><svg class="rail-glyph"'));
    // The Spectrum draws the same row in its console line, by its emblem, and both send its act.
    const painted = app('four'), zx = app('four', 'spectrum'), book = page.rail!.find(r => r.id === 'encyclopedia')!;
    PageActs.take(painted, book)();
    expect(ZxPages.title(zx).rail!.map(m => m.id)).toContain('encyclopedia');
    expect(painted.did).toEqual(['book four']);
    // Not on how a new game begins, nor on Quit's page.
    expect(OpeningPages.begin().rail).toBeUndefined();
    expect(OpeningPages.closed(false).rail).toBeUndefined();
  });
  it('opens on four big cards, Wonders, Ancestries, Callings and Perks, the engine\'s page in both clients', () => {
    const page = BookPages.page('four', catalog, settings('painted'));
    const four = page.rows.filter(r => r.group);
    expect(page.hints.present).toBe('cards');
    expect(four.map(r => [r.id, r.label])).toEqual([['wonders', 'Wonders'], ['peoples', 'Ancestries'],
      ['callings', 'Callings'], ['perks', 'Perks']]);
    // The callings', the ancestries' and the perks' open their chapters here (OR-2901), the callings each by its
    // figure; the wonders, which a life's making does not hold, open the encyclopedia apart.
    expect(four.map(r => r.act)).toEqual([{ kind: 'read', href: 'encyclopedia/wonders.html' },
      { kind: 'book', at: 'peoples' }, { kind: 'book', at: 'callings' }, { kind: 'book', at: 'perks' }]);
    expect(four[2]!.figures!.length).toBe(catalog.callings.filter(c => c.figure).length);
    const html = renderToStaticMarkup(createElement(BookPage.View, { app: app('four') }));
    const cards = [...html.matchAll(/class="book-card"[^>]*data-action="(\w+)"/g)].map(m => m[1]);
    expect(cards).toEqual(['wonders', 'peoples', 'callings', 'perks']);
    // Each by its part's drawn emblem (the owner, 2 December: "only one of which has an image"; OR-7171).
    expect([...html.matchAll(/<img class="book-card-emblem" src="paintings\/emblems\/ontology\/(\w+)\.webp"/g)]
      .map(m => m[1])).toEqual(['wonder', 'life', 'calling', 'perk']);
    expect(html).toContain('data-theme="folio"');
    const zx = ZxPages.book(app('four', 'spectrum'));
    expect(zx.rows.map(r => r.id)).toEqual(page.rows.map(r => r.id));
    // Each card's chapter is in the encyclopedia, and its own landing opens on the same four.
    const book = new Encyclopedia(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon), []);
    const site = new EncyclopediaHtml(book), landing = site.landing();
    const big = [...(/<nav class="four" aria-label="Where to begin">([^]*?)<\/nav>/.exec(landing)![1]!)
      .matchAll(/<a class="card big" href="(\w+)\.html"/g)].map(m => m[1]);
    expect(big).toEqual(['wonders', 'peoples', 'callings', 'perks']);
    expect(site.chapter(book.chapters.find(c => c.id === 'perks')!)).toContain('id="trait-far-seeing"');
    expect(site.chapter(book.chapters.find(c => c.id === 'wonders')!)).toContain('id="wonder-celestial-observatory"');
  });
  // OR-2901: a reader moves through one kind of page. The ancestries and the perks, each a chapter of its things
  // and each thing's page a page deep, the pages either side and the way back to the chapter.
  it('opens the ancestries and the perks in the frame, each a chapter and each thing a page', () => {
    for (const [chapter, all] of [['peoples', catalog.ancestries], ['perks', catalog.perks]] as const) {
      const list = BookPages.page(chapter, catalog, settings('painted'));
      expect(list.rows.filter(r => r.id !== 'back').map(r => r.id)).toEqual(all.map(x => x.id));
      const first = list.rows[0]!, at = (first.act as { at: string }).at;
      expect(at).toBe(`${chapter}:${all[0]!.id}`);
      const leaf = BookPages.page(at, catalog, settings('painted'));
      expect(leaf.ask).toBe(all[0]!.name);
      expect(leaf.leaf?.entry).toBeDefined();
      expect(leaf.rows.map(r => r.id)).toEqual(['next', 'before', 'back']);
      expect(leaf.rows.at(-1)!.act).toEqual({ kind: 'book', at: chapter });
    }
    const elf = BookPages.page('peoples:elf', catalog, settings('painted'));
    expect(elf.leaf!.entry.scores).toBeDefined();
    const html = renderToStaticMarkup(createElement(BookPage.View, { app: app('peoples:elf') }));
    expect(html).toContain('data-region="gives"');
  });
  it('gives each calling its page a page deep in the frame, drawn by both clients', () => {
    const list = BookPages.page('callings', catalog, settings('painted'));
    expect(list.rows.slice(0, -1).map(r => r.act)).toEqual(catalog.callings.map(c => ({ kind: 'book',
      at: `calling:${c.id}` })));
    for (const c of catalog.callings) {
      const page = BookPages.page(`calling:${c.id}`, catalog, settings('painted'));
      expect([c.id, page.ask, !!page.leaf?.entry.statbox, (page.leaf?.entry.levels?.length ?? 0) > 0]).toEqual(
        [c.id, c.name, true, true]);
      const html = renderToStaticMarkup(createElement(BookPage.View, { app: app(`calling:${c.id}`) }));
      expect(html).toContain('data-region="statbox"');
      expect((html.match(/<tr data-level="\d"/g) ?? []).length).toBe(page.leaf!.entry.levels!.length);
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
