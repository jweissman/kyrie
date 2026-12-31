import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Creation } from '../../../web/engine/creation';
import { EngineCreation } from '../../../web/engine/engine-creation';
import { StagesRail } from '../../../web/reader/stages-rail';
import { ColourCensus } from '../../support/colour-census';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The place-mark is a place's (the owner's
// play, 29 November: "the rails with the current state … misused the 'current place' horizontal indicator, which should
// really only be for physical places and show using the atlas indicator what their opportunities are; it should never
// be for nonphysical places/concepts like 'a step in a form'"; OR-2515). The short horizontal dash is drawn only by the
// place-mark (PlaceMark), from the engine's frame.screen.place, the physical place the company stands in or a way back
// to it; the making's rail marks its steps with dots in neutral ink, told by weight, and draws no dash.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const sheets = [...new Glob('web/reader/**/*.css').scanSync('.')].sort();
// A rule's size in pixels, where it sets one plainly.
const px = (body: string, prop: string) => Number(new RegExp(`(?:^|[;{\\s])${prop}:\\s*(\\d+(?:\\.\\d+)?)px`).exec(body)?.[1] ?? NaN);

describe('Interface › The place-mark is a place\'s', () => {
  it('is drawn by the stages rail nowhere: each step a dot, by weight, in neutral ink', () => {
    const e = new EngineCreation();
    e.begun({ title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
      party: [Creation.protagonist('human', 'marks', names)] }, { campaign: 'generated', seed: 'marks' });
    const html = renderToStaticMarkup(createElement(StagesRail.View, { stages: e.state().stages, label: 'stages',
      go: () => undefined }));
    expect(html).toContain('class="stage-ticks"');
    expect(html).not.toMatch(/place-mark|place-dash|pm-accent|--pm/);
    const css = readFileSync('web/reader/creation.css', 'utf8');
    const ticks = [...ColourCensus.rules(css)].filter(r => /\.stage-ticks i/.test(r.selector));
    expect(ticks.length).toBeGreaterThanOrEqual(3);
    for (const r of ticks) {
      const [w, h] = [px(r.body, 'width'), px(r.body, 'height')];
      expect([r.selector, Number.isNaN(w) || w === h]).toEqual([r.selector, true]);
      expect(r.body).not.toMatch(/tone-|gold/);
    }
  });
  it('is drawn only where the engine names the physical place: the place\'s head, and the way back to it', () => {
    const drawers = [...new Glob('web/**/*.tsx').scanSync('.')].sort()
      .filter(f => /PlaceMark\.(View|Dash)/.test(readFileSync(f, 'utf8')));
    // (The encyclopedia over the game no longer: its way back to the place is a row of the frame's, OR-8504.)
    // The menu's beside where the place stands (AsideShown.where, the engine's from screen.place: OR-13798).
    expect(drawers).toEqual(['web/reader/aside-view.tsx', 'web/reader/stage/book-stage.tsx', 'web/reader/stage/stage.tsx']);
    const named = [/shown\.where && [^\n]*PlaceMark\.View/, /screen\.place/, /screen\.place/];
    expect(drawers.map((f, i) => named[i]!.test(readFileSync(f, 'utf8')))).toEqual([true, true, true]);
    // No other rule draws a short horizontal dash (a bar 3 px or less high and longer than it is high, up to 24 px)
    // but the place-mark's own and the line of where the company stands where no mark leads it (Stage.When).
    const dashes = sheets.flatMap(f => [...ColourCensus.rules(readFileSync(f, 'utf8'))].filter(r => {
      const [w, h] = [px(r.body, 'width'), px(r.body, 'height')];
      return h <= 3 && w > h && w <= 24;
    }).map(r => `${f}: ${r.selector}`));
    expect(dashes).toEqual(['web/reader/stage.css: .when::before', 'web/reader/stage.css: .place-mark .pm-accent',
      'web/reader/stage.css: .place-dash']);
  });
});
