import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Creation } from '../../../web/engine/creation';
import { CreationFlow } from '../../../src/creation/creation-flow';
import { ComposedOptions } from '../../../web/reader/creation/composed-options';
import { FigureCard } from '../../../web/reader/creation/figure-card';
import { Figures } from '../../../web/reader/creation/figures';
import type { Setting } from '../../../src/creation/protocol';
import making from '../../../data/origins/making.json';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › The callings' figures (the owner, 28
// November, evening: "little icons in the game for selecting the class … the four characters in gray, selecting brings
// one forward … simple cards (no borders, just a subtitle with what they are)"; register OR-2251; the owner's six
// figures, 29 November, OR-2441). The engine says each calling's small figure, a cell of the callings' sheet
// (data/origins/making.json's figures, the owner's assets/classes.png), and draws the step as figures where every
// calling offered has one; the page draws each as a borderless card, its figure beside its name, in the name's ink,
// taken as every choice of creation is.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const core: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', pronouns: 'she' }],
  offers: { ancestries: making.ancestries, callings: making.callings, perks: making.perks } };
describe('Character › The callings\' figures', () => {
  it('gives each calling offered its cell of the sheet, the mage first, the mystic\'s kept for its calling', () => {
    const figures = Object.fromEntries(Creation.catalog().callings.map(c => [c.id, c.figure]));
    expect(figures.mage).toEqual({ sheet: 'callings', at: 0, of: 6 });
    expect(making.callings.map(id => figures[id]?.at)).toEqual([2, 0, 1, 3, 5]);
    // The callings not offered to a new life have no figure.
    expect([figures.cleric, figures.bard]).toEqual([undefined, undefined]);
  });
  it('asks the calling as figures, each card its own, and the hold still takes it', () => {
    const step = new CreationFlow(core, Creation.catalog()).steps().find(s => s.id === 'calling')!;
    expect([step.present, step.all]).toEqual(['figures', true]);
    expect(step.cards.every(c => c.figure?.sheet === 'callings')).toBe(true);
    expect(step.press).toEqual({ kind: 'hold', take: 'Take up this calling', ms: expect.any(Number) });
    const offer = ComposedOptions.of(step);
    expect([offer.figures, offer.options.every(o => o.figure && !o.glyph)]).toEqual([true, true]);
  });
  it('draws a card as its figure beside its name: no mark, no border, the sheet read as a mask', () => {
    const step = new CreationFlow(core, Creation.catalog()).steps().find(s => s.id === 'calling')!;
    const option = ComposedOptions.of(step).options.find(o => o.id === 'mage')!;
    const html = renderToStaticMarkup(createElement(FigureCard.View, { option, lit: true, onConsider: () => undefined,
      onChoose: () => undefined, press: step.press }));
    expect(html).toContain('data-option="mage"');
    expect(html).toContain('data-considered="true"');
    expect(html).toContain(`<image href="${Figures.src('callings')}" x="0" y="0" width="64" height="384">`);
    expect(html).toContain('<span class="figure-name">Mage</span>');
    expect(html).not.toMatch(/row-mark|prism-bar/);
  });
});
