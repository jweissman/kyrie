import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Creation } from '../../../web/engine/creation';
import { EngineCreation } from '../../../web/engine/engine-creation';
import { CreationFlow } from '../../../src/creation/creation-flow';
import type { Setting } from '../../../src/creation/protocol';
import { PageFrame } from '../../../web/reader/page-frame';
import { Shell } from '../../../web/reader/shell';
import { StepFold } from '../../../web/reader/creation/step-fold';
import { SkyStand } from '../../../web/reader/creation/sky-stand';
import type { ReaderApp } from '../../../web/reader/reader-app';
import { ColourCensus } from '../../support/colour-census';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Creation's backdrop is the engine's hint, and one for
// every page of the making, setting out's too: the night sky its signs are read in (the owner, 28 December: "Maybe the
// 'cosmic' background should be for _every_ page in the painted creation flow"; OR-13303), never a painting (OR-1800).
// It took the place of the black curtain with the title's embers before it (27 November).
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const setting: Setting = { title: 'Marshfen', generated: true, terrain: 'forest', pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('human', 'curtain', names)] };
const frame = readFileSync('web/reader/frame.css', 'utf8');
const nothing = (): void => { /* nothing to turn */ };

describe('Interface › Creation under its sky', () => {
  it('hints the one sky for every page of the making, and the stars to read where the sky is asked', () => {
    const flow = new CreationFlow(setting, Creation.catalog());
    for (const step of flow.steps()) {
      const folio = step.present === 'figures';
      expect([step.id, step.hints?.backdrop, step.hints?.theme]).toEqual([step.id, 'sky', folio ? 'folio' : undefined]);
      expect([step.id, step.hints?.instrument]).toEqual([step.id, step.present === 'sky' ? 'stars'
        : folio ? 'emblems' : undefined]);
    }
    const engine = new EngineCreation();
    engine.begun(setting, { campaign: 'world', seed: 'curtain' });
    expect(engine.state().hints).toEqual({ backdrop: 'sky' });
  });
  it('is drawn by the frame on a flat dark, its stars and the title\'s sparks and no light, no painting behind it', () => {
    const page = renderToStaticMarkup(createElement(PageFrame.View, { kind: 'creation', backdrop: 'sky' }));
    expect(page).toMatch(/data-slot="background"[^>]*><div class="night"[^>]*><canvas class="obs-canvas"[^>]*><\/canv/);
    // The title's sparks are of it, let go from the fire (DR-533).
    expect(page.match(/data-sparks="(\w+)"/g)).toEqual(['data-sparks="stars"']);
    const app = { state: { phase: 'company', seed: 'curtain', setting,
      creation: { hints: { backdrop: 'sky' } } } } as unknown as ReaderApp;
    expect(Shell.plate(app)).toBeUndefined();
    // Its ground is still: nothing of it is animated, panned or lit, and nothing in it is a hue.
    const night = [...ColourCensus.rules(frame)].find(r => r.selector === '.night')!.body;
    expect(night).not.toMatch(/animation|transform|gradient|url\(/);
    expect(ColourCensus.greyless(night)).toBe(false);
  });
  it('stands where the instrument read through it left it, until it is turned again', () => {
    const before = SkyStand.now();
    renderToStaticMarkup(createElement(function Steps() { SkyStand.use(undefined); return null; }));
    expect(SkyStand.now()).toEqual(before);
  });
});

// How one presents, asked by its question and three large cards (the owner, 28 December: "a very simple screen --
// basically just those three as large cards … even the menu action item could 'hide' beneath a little folding arrow so
// that we could present the screen as plainly as possible"; OR-13304): the rest of the page is behind one small arrow,
// whose words are the engine's, and is every other step's own when it is unfolded.
describe('Interface › How one presents, by three large cards', () => {
  const step = new CreationFlow(setting, Creation.catalog()).steps().find(s => s.id === 'presenting')!;
  const drawn = (open: boolean): string => {
    const { header, narrative, rail } = StepFold.parts({ step, open, turn: nothing,
      stages: createElement('ol', { className: 'stages' }), rail: createElement('div', { className: 'creation-edge' }) });
    return renderToStaticMarkup(createElement('div', {}, header, narrative, rail));
  };
  it('asks for three large cards, each with its emblem, and the rest folded, on that page alone', () => {
    expect([step.present, step.all, step.emblems, step.fold]).toEqual(['large', true, true, 'The rest of the page']);
    expect(step.cards.map(c => [c.id, c.emblem])).toEqual([['she', 'as_she'], ['he', 'as_he'], ['they', 'as_they']]);
    // Set out now, and every other way out, stands in the open on every later page.
    expect(new CreationFlow(setting, Creation.catalog()).steps().filter(s => s.fold).map(s => s.id)).toEqual(['presenting']);
  });
  it('shows the question and one small arrow; unfolded, the stages, the sentence, how it is made and the ways out', () => {
    const shut = drawn(false), open = drawn(true);
    expect(shut).toBe('<div><h1 class="ask">How do you present?</h1><button type="button" class="rail-mark fold-mark" '
      + 'data-control="creation-mark" data-action="step-fold" aria-label="The rest of the page" aria-expanded="false" '
      + 'data-nav="true"><i aria-hidden="true"></i></button></div>');
    expect(open).toContain('aria-expanded="true"');
    for (const part of ['class="stages"', 'class="creation-edge"', step.cards[0]!.say!, step.how ?? 'class="ask"']) {
      expect(open).toContain(part);
    }
  });
});
