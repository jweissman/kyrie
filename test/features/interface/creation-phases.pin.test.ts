import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Creation } from '../../../web/engine/creation';
import { EngineCreation } from '../../../web/engine/engine-creation';
import { StagesRail } from '../../../web/reader/stages-rail';
import type { Setting } from '../../../src/creation/protocol';
import making from '../../../data/origins/making.json';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The phases of creation (the owner, 29
// November: "let's make sure we do work out phases so we can show steps of creation"; OR-2480). The engine gathers the
// steps it asks into a few named phases (Who, Calling, Before, Name) and setting out, each done, here or ahead, its
// steps so; a step it does not ask (one card, or left unasked by the setting) is in no phase, and a phase with none is
// not shown. The calling's phase carries the calling's small figure once one is taken. The page draws the phases as the
// rail, a tick for each step, the figure tiny beside its phase.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const setting = (offers?: Setting['offers']): Setting => ({ title: 'Marshfen', generated: true,
  pitch: { heading: '', text: '' }, names, party: [Creation.protagonist('human', 'phases', names)], ...offers ? { offers } : {} });
const core = setting({ ancestries: making.ancestries, callings: making.callings,
  unasked: ['before', 'trade'] });
const made = (s: Setting) => { const e = new EngineCreation(); e.begun(s, { campaign: 'generated', seed: 'phases' }); return e; };
const phases = (e: EngineCreation) => e.state().stages.map(s => [s.id, s.label, s.steps!.map(t => t.id)]);
describe('Interface › The phases of creation', () => {
  it('gathers the steps asked into phases, the steps not asked counted in none', () => {
    const e = made(core);
    // The reference game's core: one people (not asked), no life before (unasked), and the perk last (DR-383).
    expect(phases(e)).toEqual([['who', 'Who', ['presenting', 'sign']], ['calling', 'Calling', ['calling']],
      ['name', 'Name', ['name']], ['perk', 'Perk', ['perk']], ['go', 'Set out', ['go']]]);
    // A mage's art is the calling's phase, asked once the calling is; the first spells are given (DR-383).
    e.choose('presenting', 'she'); e.choose('sign', 'sign_fox'); e.choose('calling', 'mage');
    expect(phases(e)[1]).toEqual(['calling', 'Calling', ['calling', 'specialty']]);
    const s = e.state().stages;
    expect(s.map(x => x.state)).toEqual(['done', 'here', 'ahead', 'ahead', 'ahead']);
    expect(s[1]!.steps!.map(t => t.state)).toEqual(['done', 'here']);
    // A whole catalog asks the people too, among who one is, and the life before.
    const whole = made(setting());
    expect(phases(whole).map(([id, , steps]) => [id, steps])).toEqual([['who', ['presenting', 'you', 'sign']],
      ['calling', ['calling']], ['before', ['before']], ['name', ['name']], ['perk', ['perk']], ['go', ['go']]]);
  });
  it('sets the calling\'s figure beside its phase once it is taken, and the rail draws it tiny', () => {
    const e = made(core);
    expect(e.state().stages.find(s => s.id === 'calling')!.figure).toBeUndefined();
    e.choose('presenting', 'she'); e.choose('sign', 'sign_fox'); e.choose('calling', 'thief');
    const stages = e.state().stages;
    expect(stages.find(s => s.id === 'calling')!.figure).toEqual({ sheet: 'callings', at: 1, of: 7 });
    expect(stages.filter(s => s.figure).map(s => s.id)).toEqual(['calling']);
    const html = renderToStaticMarkup(createElement(StagesRail.View, { stages, label: 'stages', go: () => undefined }));
    // A tick for each step of each phase, two lit done, one here; the figure in the calling's phase, by its own mask.
    expect((html.match(/<i data-step=/g) ?? []).length).toBe(stages.flatMap(s => s.steps!).length);
    expect(html).toMatch(
      /data-phase="calling".*class="calling-figure figure-tiny stage-figure".*mask id="stage-callings-1"/);
  });
});
