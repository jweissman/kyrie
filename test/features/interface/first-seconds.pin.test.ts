import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TitlePage } from '../../../web/reader/title-page';
import { OpeningPages } from '../../../src/creation/opening-pages';
import { ColourCensus } from '../../support/colour-census';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The first five seconds (the owner's play,
// 30 November, night: "On the first screen, I saw options before the rest of the UI faded in. If we're fading the
// entire UI which I don't think I recommend from a UX point of view, animation should be sparing and transparency
// double so — fine to fade the painting from black for instance. But also I thought we were doing a constrained
// start"; OR-4852). The stab goes out to the dark; the title is then cut to whole: its name, its rows and its rail
// there at once, never one before another (the rows had risen one by one, the name before them and the book after, the
// whole page faded up besides); only the embers come up out of the dark behind it.
const frame = readFileSync('web/reader/frame.css', 'utf8');
const rules = [...ColourCensus.rules(frame)];
describe('Interface › The first five seconds', () => {
  it('cuts to the title whole: nothing of its name, rows or rail rises, fades or comes after another', () => {
    const title = rules.filter(r => /title-(menu|main|rail|page)|\.mark\b|title-line/.test(r.selector)
      && !/@keyframes/.test(r.selector));
    expect(title.filter(r => /animation(-delay)?:(?!\s*none)/.test(r.body)).map(r => r.selector)).toEqual([]);
    // The frame's arrival fade is not the title's (it had faded the whole page up as it came, and back from Options).
    expect(rules.find(r => r.selector === '.frame > .title-page')?.body).toMatch(/animation: none/);
  });
  it('fades only the embers up from the dark behind it, and hides the page under the stab', () => {
    expect(rules.find(r => r.selector === '.beat-reveal .motes')?.body).toMatch(/animation: fade-in/);
    expect(rules.find(r => r.selector === '.beat-ident :is(.title-main, .title-rail)')?.body).toMatch(/visibility: hidden/);
  });
  it('offers nothing it cannot yet use: its two rows at most and the rail\'s three marks, each a way somewhere', () => {
    const app = { state: { phase: 'title', options: {} }, props: { query: new URLSearchParams() },
      opening: { way: () => undefined, kept: () => undefined } } as never;
    const html = renderToStaticMarkup(createElement(TitlePage.View, { app }));
    const pressed = [...html.matchAll(/<button\b[^>]*data-action="([^"]+)"/g)].map(m => m[1]).filter(a => a !== 'skip');
    expect(pressed).toEqual(['begin', 'serial', 'options', 'encyclopedia']);
    for (const row of [...OpeningPages.title().rows, ...OpeningPages.rail]) {
      expect([row.id, row.act.kind === 'quit']).toEqual([row.id, false]);
    }
  });
  it('answers a rail press during the reveal as its own way, so one click opens the encyclopedia', () => {
    const target = (classes: string) => ({ target: { closest: (selector: string) =>
      classes.split(' ').some(c => selector.split(/[, ]+/).includes(`.${c}`)) ? {} : null } });
    expect(TitlePage.reveals({ type: 'pointerdown', ...target('rail-mark title-mark') } as unknown as Event)).toBe(true);
    expect(TitlePage.reveals({ type: 'pointerdown', ...target('painting') } as unknown as Event)).toBe(false);
  });
});
