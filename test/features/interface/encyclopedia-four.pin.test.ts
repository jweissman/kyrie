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
// perks"; OR-2514). The title's quiet book link is a row of the engine's with its own act (OpeningPages.book), never
// one of its four; what it opens is the engine's pages (BookPages), drawn by both of the page's clients: the four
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
  it('is a quiet book link on the title, the engine\'s row with its own act, beside the four and never one of them', () => {
    const page = OpeningPages.title();
    expect(page.book).toEqual({ id: 'encyclopedia', label: 'The encyclopedia', said: 'The encyclopedia: where to begin',
      act: { kind: 'book', at: 'four' } });
    expect(page.rows.map(r => r.id)).not.toContain('encyclopedia');
    const html = renderToStaticMarkup(createElement(TitlePage.View, { app: app('four') }));
    const link = new RegExp('<button type="button" class="title-book" data-control="book-link" data-action="encyclopedia"'
      + '[^>]*>(<svg[^]*?</svg>)(.*?)</button>');
    expect(link.exec(html)?.slice(2)).toEqual(['The encyclopedia']);
    // The Spectrum draws the same row under its rows, quietly, and both send its act.
    const painted = app('four'), zx = app('four', 'spectrum');
    PageActs.take(painted, page.book!)();
    expect(renderToStaticMarkup(createElement('div', null, ZxPages.title(zx).under))).toContain(
      '<button type="button" class="zx-quiet" data-control="zx-quiet" data-action="encyclopedia"');
    expect(painted.did).toEqual(['book four']);
    // Not on how a new game begins, nor on Quit's page.
    expect(OpeningPages.begin().book).toBeUndefined();
    expect(OpeningPages.closed(false).book).toBeUndefined();
  });
  it('opens on four big cards, Wonders, Ancestries, Callings and Perks, the engine\'s page in both clients', () => {
    const page = BookPages.page('four', catalog, settings('painted'));
    const four = page.rows.filter(r => r.group);
    expect(page.hints.present).toBe('cards');
    expect(four.map(r => [r.id, r.label])).toEqual([['wonders', 'Wonders'], ['peoples', 'Ancestries'],
      ['callings', 'Callings'], ['perks', 'Perks']]);
    // The callings' opens their pages here, each by its figure; the long chapters open the encyclopedia apart.
    expect(four.map(r => r.act)).toEqual([{ kind: 'read', href: 'encyclopedia/wonders.html' },
      { kind: 'read', href: 'encyclopedia/peoples.html' }, { kind: 'book', at: 'callings' },
      { kind: 'read', href: 'encyclopedia/perks.html' }]);
    expect(four[2]!.figures!.length).toBe(catalog.callings.filter(c => c.figure).length);
    const html = renderToStaticMarkup(createElement(BookPage.View, { app: app('four') }));
    const cards = [...html.matchAll(/class="book-card"[^>]*data-action="(\w+)"/g)].map(m => m[1]);
    expect(cards).toEqual(['wonders', 'peoples', 'callings', 'perks']);
    expect(html).toContain('data-theme="folio"');
    const zx = ZxPages.book(app('four', 'spectrum'));
    expect(zx.rows.map(r => r.id)).toEqual(page.rows.map(r => r.id));
    // Each card's chapter is in the encyclopedia, whose own landing opens on the library's nine groups by the owner's
    // emblems (EncyclopediaGroups), each card's chapter among them.
    const book = new Encyclopedia(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon), []);
    const site = new EncyclopediaHtml(book), landing = site.landing();
    const groups = [...landing.matchAll(/<section class="group" id="group-(\w+)"/g)].map(m => m[1]);
    expect(groups).toEqual(['planes', 'wonders', 'gods', 'magic', 'perks', 'callings', 'lives', 'animals', 'plants']);
    const chapters = [...landing.matchAll(/<a class="card" href="(\w+)\.html"/g)].map(m => m[1]);
    expect(['wonders', 'peoples', 'callings', 'perks'].filter(c => !chapters.includes(c))).toEqual([]);
    expect(site.chapter(book.chapters.find(c => c.id === 'perks')!)).toContain('id="trait-far-seeing"');
    expect(site.chapter(book.chapters.find(c => c.id === 'wonders')!)).toContain('id="item-amulet-of-focus"');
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
    expect(OpeningPages.options(now, true).book).toBeUndefined();
  });
});
