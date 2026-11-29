import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Creation } from '../../../web/engine/creation';
import { EngineCreation } from '../../../web/engine/engine-creation';
import { ComposedOptions } from '../../../web/reader/creation/composed-options';
import { ComposedCreation } from '../../../web/reader/creation/composed-creation';
import { StagesRail } from '../../../web/reader/stages-rail';
import { LifeCard } from '../../../web/reader/creation/life-card';
import type { Setting } from '../../../src/creation/protocol';
import making from '../../../data/origins/making.json';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › The calling as an instrument (the owner,
// 29 November: "the instrument for selecting them should be 'interesting' but then their subsequent use should be tiny
// icons, indicators in the rail where the person is being built"; 28 November: "the four characters in gray, selecting
// brings one forward"; OR-2481). The engine says the step is drawn as figures; the page sets them in a row, the one
// considered forward with its short line under the row; once taken, the calling stands as its tiny figure in the rail
// and in the life made, nowhere large.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const core: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('human', 'instrument', names)],
  offers: { ancestries: making.ancestries, callings: making.callings, perks: making.perks, unasked: ['before', 'trade'] } };
const made = () => { const e = new EngineCreation(); e.begun(core, { campaign: 'generated', seed: 'instrument' }); return e; };
describe('Character › The calling as an instrument', () => {
  it('stands the figures in a row, the one considered come forward and said in a line', () => {
    const step = made().state().steps.find(s => s.id === 'calling')!;
    expect(step.present).toBe('figures');
    const offer = ComposedOptions.of(step);
    const html = renderToStaticMarkup(createElement(ComposedCreation.Options, { offer, page: step.page,
      turn: () => undefined, lit: 'ranger', consider: () => undefined, choose: () => undefined, read: () => undefined, press: step.press }));
    // One row of every calling offered, each its figure over its name; only the one considered forward.
    expect((html.match(/data-control="figure"/g) ?? []).length).toBe(step.cards.length);
    expect(html).toContain('class="composed-figures" data-figures');
    expect((html.match(/data-considered="true"/g) ?? []).length).toBe(1);
    expect(html).toMatch(/data-option="ranger"[^>]*data-considered="true"/);
    // Its short line, the calling's own aside, under the row.
    expect(html).toContain('<p class="figure-said" data-figure-said="ranger" aria-live="polite">Bow, spear and woodcraft</p>');
  });
  it('once taken, stands for the life tiny in the rail and in the life made, never large', async () => {
    const e = made();
    e.choose('presenting', 'he'); e.choose('sign', 'sign_fox'); e.choose('calling', 'monk');
    const s = e.state(), rail = renderToStaticMarkup(createElement(StagesRail.View, { stages: s.stages,
      label: 'stages', go: () => undefined }));
    expect(rail).toContain('<svg class="figure stage-figure" viewBox="0 0 64 64"');
    const life = renderToStaticMarkup(createElement(LifeCard.View, { portrait: s.portrait }));
    expect(life).toContain('<svg class="figure life-figure" viewBox="0 0 64 64"');
    // Each drawn by its class's size in the stylesheet: 14 px, within the 12 to 16 asked.
    const css = await Bun.file(`${import.meta.dir}/../../../web/reader/creation.css`).text();
    for (const cls of ['.stages-rail .stage-figure', '.composed .creation-life .life-figure']) {
      const rule = css.slice(css.indexOf(`${cls} {`)).split('}')[0]!;
      expect([cls, /width: 14px; height: 14px/.test(rule)]).toEqual([cls, true]);
    }
  });
});
