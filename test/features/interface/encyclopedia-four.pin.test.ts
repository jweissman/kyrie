import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OpeningPages } from '../../../src/creation/opening-pages';
import { TitlePage } from '../../../web/reader/title-page';
import { CanonVocabulary } from '../../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../../src/item-catalog';
import { Handbooks } from '../../../src/handbook/handbooks';
import { Encyclopedia } from '../../../src/handbook/encyclopedia';
import { EncyclopediaHtml } from '../../../src/handbook/encyclopedia-html';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The encyclopedia, brought back subtly
// (the owner, 29 November: "We could bring back the encyclopedia _subtly_ -- no more than a book link from the title
// page and nice entrypoint into it which gives you clear entrypoints. Four big cards: wonders, ancestries, classes,
// perks"; OR-2514). The title's page hints a quiet book link, never a row (its four rows stay four); the encyclopedia
// opens on four big cards, each its chapter; in play nothing changes: it is unearned until a library is stood in.
describe('Interface › The encyclopedia, brought back subtly', () => {
  it('is a quiet book link on the title, the engine\'s hint, beside the four rows and never one of them', () => {
    const page = OpeningPages.title();
    expect(page.hints.book).toEqual({ label: 'The encyclopedia', href: 'encyclopedia/index.html' });
    expect(page.rows.map(r => r.id)).not.toContain('encyclopedia');
    const app = { state: { phase: 'title', options: {} }, props: { query: new URLSearchParams('dev') },
      opening: { way: () => undefined, kept: () => undefined, quit: () => undefined } } as never;
    const html = renderToStaticMarkup(createElement(TitlePage.View, { app }));
    const link = new RegExp('<a class="title-book" href="encyclopedia/index.html" data-id="encyclopedia">'
      + '(<svg[^]*?</svg>)(.*?)</a>');
    expect(link.exec(html)?.slice(2)).toEqual(['The encyclopedia']);
    expect(link.exec(html)![1]).toMatch(/^<svg class="title-book-mark"/);
    // Not on how a new game begins, nor on Quit's page.
    expect(OpeningPages.begin().hints.book).toBeUndefined();
    expect(OpeningPages.closed(false).hints.book).toBeUndefined();
  });
  it('opens on four big cards, Wonders, Ancestries, Callings and Perks, each its chapter', () => {
    const book = new Encyclopedia(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon), []);
    const html = new EncyclopediaHtml(book), landing = html.landing();
    const four = /<nav class="four" aria-label="Where to begin">([^]*?)<\/nav>/.exec(landing)![1]!;
    const cards = [...four.matchAll(/<a class="card big" href="(\w+)\.html" data-chapter="\w+"><h2>([^<]+)<\/h2>/g)]
      .map(m => [m[1], m[2]]);
    expect(cards).toEqual([['wonders', 'Wonders'], ['peoples', 'Ancestries'], ['callings', 'Callings'], ['perks', 'Perks']]);
    for (const [id] of cards) {
      const chapter = book.chapters.find(c => c.id === id)!;
      expect([id, (html.chapter(chapter).match(/class="item/g) ?? []).length > 4]).toEqual([id, true]);
    }
    // The perks a life may begin with, and the feats a calling offers later; the wonders, worn and spent.
    const perks = html.chapter(book.chapters.find(c => c.id === 'perks')!);
    for (const id of ['trait-far-seeing', 'trait-haggler']) { expect(perks).toContain(`id="${id}"`); }
    const wonders = html.chapter(book.chapters.find(c => c.id === 'wonders')!);
    expect(wonders).toContain('id="item-amulet-of-focus"');
    // The rest of the book is still there, ruled under them.
    expect(landing).toContain('<p class="over rest">The rest of the book</p>');
  });
  it('changes nothing in play: the encyclopedia stays unearned there until a library is stood in', () => {
    const now = { size: 'usual', rolls: 'shown' } as const;
    expect(OpeningPages.options(now, true).rows.map(r => r.id)).not.toContain('encyclopedia');
    expect(OpeningPages.options(now, true, true).rows.map(r => r.id)).toContain('encyclopedia');
    expect(OpeningPages.options(now, true).hints.book).toBeUndefined();
  });
});
