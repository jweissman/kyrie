import { Books } from '../../../src/presentation/books';
import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Creation } from '../../../web/engine/creation';
import { EngineCreation } from '../../../web/engine/engine-creation';
import { ComposedOptions } from '../../../web/reader/creation/composed-options';
import { ComposedCreation } from '../../../web/reader/creation/composed-creation';
import { ComposedRow } from '../../../web/reader/creation/composed-row';
import { CreationCards } from '../../../web/reader/creation/creation-cards';
import { LifeCard } from '../../../web/reader/creation/life-card';
import { StagesRail } from '../../../web/reader/stages-rail';
import { FigureMark } from '../../../src/presentation/figure-mark';
import { ReferenceSettlement } from '../../../src/world/reference-settlement';
import { CreationReview } from '../../../src/creation/creation-review';
import { CanonVocabulary } from '../../../src/canon/canon-vocabulary';
import { Figures } from '../../../web/reader/creation/figures';
import { Handbooks } from '../../../src/handbook/handbooks';
import { Encyclopedia } from '../../../src/handbook/encyclopedia';
import { EncyclopediaHtml } from '../../../src/handbook/encyclopedia-html';
import { CatalogContext } from '../../../src/item-catalog';
import type { Setting } from '../../../src/creation/protocol';
import making from '../../../data/origins/making.json';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › A calling's figure, the design system's
// (the owner, 29 November: "We could try _one_ tick higher magnification (small-medium icon size) on the icons. And if
// we use them here … they need to become design system elements … not only on the menu item … but also in the
// encyclopedia entry for the class"; OR-2512): one element (FigureMark: the page's Figures.View and the encyclopedia's
// FigureMark.svg the same), at three sizes each a whole fraction of the 64 px cell, and no other: icon, 32 px, wherever
// a calling is named (the calling's row of figures, its page in the book, the life made, the review, the encyclopedia),
// tiny, 16 px, in the making's rail, whole, 64 px, for the one come forward. Documented in doc/design/foundations.md;
// its rules in foundations.css, the encyclopedia given the same.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const core: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('human', 'figure-mark', names)],
  offers: { ancestries: making.ancestries, callings: making.callings, perks: making.perks, unasked: ['before', 'trade'] } };
const made = () => { const e = new EngineCreation(); e.begun(core, { campaign: 'generated', seed: 'figure-mark' }); return e; };
// Each figure drawn in a piece of markup: its size's class and its pixels.
const svg = /<svg class="calling-figure figure-(\w+)[^"]*" width="(\d+)" height="(\d+)"/g;
const drawn = (html: string) => [...html.matchAll(svg)].map(m => [m[1]!, Number(m[2]), Number(m[3])] as const);

describe('Character › A calling\'s figure, the design system\'s', () => {
  it('has three sizes, each a whole fraction of its cell, and its rules the same on the page and in the book', () => {
    expect(FigureMark.px).toEqual({ tiny: 16, icon: 32, whole: 64 });
    for (const px of Object.values(FigureMark.px)) { expect(FigureMark.cell % px).toBe(0); }
    const foundations = readFileSync('web/reader/foundations.css', 'utf8');
    for (const line of FigureMark.css.trim().split('\n')) { expect(foundations).toContain(line); }
    expect(readFileSync('doc/design/foundations.md', 'utf8')).toMatch(/\*\*`\.calling-figure`\*\*/);
    // The page's element and the encyclopedia's are one: the same markup for the same figure and size.
    const f = ReferenceSettlement.figure('mage')!;
    const page = renderToStaticMarkup(createElement(Figures.View, { figure: f, size: 'icon' }));
    expect(page).toBe(FigureMark.svg(f, { size: 'icon' }));
  });
  // The calling's own step draws no figure (OR-7190): its instrument the owner's emblems, its rows their names alone.
  it('stands nowhere on the calling\'s own step, whose wheel is the owner\'s emblems', () => {
    const step = made().state().steps.find(s => s.id === 'calling')!;
    const html = renderToStaticMarkup(createElement(ComposedCreation.Options, { offer: ComposedOptions.of(step),
      turn: () => undefined, lit: 'monk', consider: () => undefined, choose: () => undefined, read: () => undefined,
      press: step.press }));
    expect(drawn(html)).toEqual([]);
  });
  it('stands at its icon size by the calling\'s name on its page in the book, in the life made and in the review', () => {
    const e = made(), step = e.state().steps.find(s => s.id === 'calling')!, card = step.cards.find(c => c.id === 'thief')!;
    const page = renderToStaticMarkup(createElement(CreationCards.Book, { card, section: 'Callings',
      back: () => undefined, before: card, after: card, page: () => undefined }));
    expect(drawn(/<h2 class="book-title">.*?<\/h2>/.exec(page)![0])).toEqual([['icon', 32, 32]]);
    e.choose('presenting', 'she'); e.choose('sign', 'sign_fox'); e.choose('calling', 'thief');
    const s = e.state();
    expect(drawn(renderToStaticMarkup(createElement(LifeCard.View, { portrait: s.portrait })))).toEqual([['icon', 32, 32]]);
    const reviewed = CreationReview.review(s.steps).find(r => r.step === 'calling')!;
    expect(reviewed.figure).toEqual(ReferenceSettlement.figure('thief'));
    const row = renderToStaticMarkup(createElement(ComposedRow.View, { option: { id: 'change-calling', name: reviewed.head,
      aside: reviewed.name, figure: reviewed.figure! }, onConsider: () => undefined, onChoose: () => undefined }));
    expect(drawn(row)).toEqual([['icon', 32, 32]]);
    // And tiny in the rail, a quarter of its cell (from making-1129's rail).
    const rail = renderToStaticMarkup(createElement(StagesRail.View, { stages: s.stages, label: 'stages', go: () => undefined }));
    expect(drawn(rail)).toEqual([['tiny', 16, 16]]);
  });
  it('stands at its icon size by each offered calling\'s name in the encyclopedia, and in a row on its card', () => {
    const book = new Encyclopedia(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon), []);
    const html = new EncyclopediaHtml(book), callings = html.chapter(book.chapters.find(c => c.id === 'callings')!);
    for (const id of making.callings) {
      const head = new RegExp(`<article class="item entry calling-page" id="class-${id}"><h3><a class="entry-name" href="\\?entry=class-${
        id}">(<svg[^]*?</svg>)`).exec(callings);
      expect([id, drawn(head?.[1] ?? '')]).toEqual([id, [['icon', 32, 32]]]);
      expect(head![1]).toContain(`href="../paintings/figures/callings.png" x="0" y="${-64 * making.figures.cells.indexOf(id)}"`);
    }
    // On the Player's Handbook's page of subjects since the book question (OR-8503).
    const players = html.bookPage(Books.byId('players')!);
    const card = /<a class="card big" href="callings.html"[^]*?<\/a>/.exec(players)![0];
    // The card draws every figure of the sheet: the mystic's too, one calling with the monk and offered by no drawn
    // country (the owner, 9 December), its rules still in the book.
    expect(drawn(card)).toEqual(making.figures.cells.map(() => ['icon', 32, 32]));
  });
});
