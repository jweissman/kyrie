import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PrologueStage } from '../../../web/reader/stage/prologue-stage';
import { Prologue, type Told } from '../../../src/presentation/prologue';
import type { Screen } from '../../../src/presentation/screen-types';
import { ColourCensus } from '../../support/colour-census';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › Notices go to the log (the owner's play,
// 1 December, OR-5140: "Some information faded in … it wasn't even true narration, just some toast that we should send
// to the log"). The opening's last page had brought the first goal up under its words 1.4 s after them, faded in
// ("Your first goal: …", .beat + .onward). It is the log's note on the opening now, and the first place says it at
// once; no page of the opening says it, and nothing that informs comes up by a fade.
const told: Told = { title: 'Coming home', beats: ['The letter is in your coat.', 'The town comes into sight.'],
  aim: 'Find the miller.', on: Prologue.onward };
const screen = { clock: 'morning', elapsed: 0, place: { id: 'yard' } } as unknown as Screen;
const page = (kind: 'beat' | 'after') => {
  const app = { state: { phase: 'play', seed: 'pin', frame: { screen: { dark: true, objectives: [told.aim] }, leaf: {},
    question: { opening: { told, page: kind === 'beat' ? { kind, at: 1, last: true } : { kind }, rows: [told.on] } } } } };
  return renderToStaticMarkup(createElement(PrologueStage.View, { app: app as never }));
};
describe('Interface › Notices go to the log', () => {
  it('keeps the first goal as the opening\'s note in the log', () => {
    expect(Prologue.entry(told, screen).notes).toEqual(['Your first goal: Find the miller.']);
    expect(Prologue.entry({ ...told, aim: undefined } as Told, screen).notes).toEqual([]);
  });
  it('says no first goal on any page of the opening', () => {
    for (const kind of ['beat', 'after'] as const) {
      const html = page(kind);
      expect(html).toContain('Go on');
      expect(html).not.toMatch(/first goal|Find the miller/i);
    }
  });
  it('fades nothing that informs in: the opening\'s words, a thing seen through and a level gained come at once', () => {
    const rules = [...ColourCensus.rules(readFileSync('web/reader/stage.css', 'utf8'))];
    const informs = rules.filter(r => /\.(onward|first-aim|seen-through|notes)\b/.test(r.selector)
      && !/@keyframes/.test(r.selector));
    expect(informs.filter(r => /animation(-name)?:(?!\s*none)/.test(r.body)).map(r => r.selector)).toEqual([]);
  });
});
