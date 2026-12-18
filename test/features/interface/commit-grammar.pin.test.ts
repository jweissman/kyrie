import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Creation } from '../../../web/engine/creation';
import { EngineCreation } from '../../../web/engine/engine-creation';
import { CreationFlow } from '../../../src/creation/creation-flow';
import { CreationReview } from '../../../src/creation/creation-review';
import { Presses } from '../../../src/presentation/press';
import { ReferenceSettlement } from '../../../src/world/reference-settlement';
import type { Region } from '../../../src/world/region-writer';
import type { Setting } from '../../../src/creation/protocol';
import { SetOut } from '../../../web/reader/creation/set-out';
import making from '../../../data/origins/making.json';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › Creation teaches how a choice is
// committed (the owner's play, 28 November, evening: "it's weirdly inconsistent with the other pages about whether it
// needs short or long press. We shouldn't vary it up within a segment, although we should use character creation flow
// as a way to _document_ all the different ways we ask you to commit (ie short press/single tap, long press,
// 'ultralong' press" … "one final celebratory 'ultralong' press for 3-5 seconds or so to finalize our character" …
// "Step 7 is still the forbidden one ('what did you do') that at this point I think we have to say _must_ be answered
// diegetically or not at all"; OR-2227, OR-2228). A census of the making's weights, as the engine says them: the steps
// a press takes, then those a hold takes, then setting out, held long; each weight in one run, never back to a lighter
// one.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] }, elf: { she: ['Ithil'], he: ['Lorin'],
  they: ['Aerin'] } };
const country = (offers?: Setting['offers']): Setting => ({ title: 'Marshfen', generated: true,
  pitch: { heading: '', text: '' }, names, party: [Creation.protagonist('human', 'grammar', names)],
  ...offers ? { offers } : {} });
const reference: Setting['offers'] = { ancestries: making.ancestries, callings: making.callings, perks: making.perks,
  unasked: ['before', 'trade'] };
const elsewhere = ReferenceSettlement.offers({ settlements: [] } as unknown as Region) as Setting['offers'];
// The weights of a making, step by step and setting out last, for a calling.
const weights = (setting: Setting, calling: string) => {
  const e = new EngineCreation();
  e.begun(setting, { campaign: 'generated', seed: 'grammar' });
  e.choose('calling', calling);
  const s = e.state();
  return [...s.steps.map(x => Presses.weight(x.press)), Presses.weight(s.made.press)];
};
describe('Interface › Creation teaches how a choice is committed', () => {
  it('asks a press first, then holds, then the long hold that makes the life, never going back to a lighter', () => {
    for (const setting of [country(reference), country(elsewhere), country()]) {
      for (const calling of making.callings) {
        const w = weights(setting, calling);
        expect([calling, w]).toEqual([calling, [...w].sort((a, b) => a - b)]);
        expect([w[0], w.at(-1), w.filter(x => x === 2).length]).toEqual([0, 2, 1]);
        expect(w).toContain(1);
      }
    }
  });
  it('holds setting out three to five seconds, and says so', () => {
    const made = CreationReview.made;
    expect(made.ms).toBeGreaterThanOrEqual(3000);
    expect(made.ms).toBeLessThanOrEqual(5000);
    const html = renderToStaticMarkup(createElement(SetOut.View, { name: 'Set out into Marshfen',
      made: { press: made, how: CreationReview.hows.made, taken: CreationReview.setting }, go: () => undefined }));
    expect(html).toContain('data-option="set-out"');
    expect(html).toContain('data-press="hold"');
    expect(html).toContain(`--hold:${made.ms}ms`);
    // Said under the last page's two acts (ComposedGo), in the engine's words.
    expect(CreationReview.hows.made).toBe('Hold it a long while to make your character.');
  });
  it('asks nowhere drawn what the life did before, nor its trade', () => {
    for (const setting of [country(reference), country(elsewhere)]) {
      const ids = new CreationFlow(setting, Creation.catalog()).steps().map(s => s.id);
      expect(ids.filter(id => id === 'before' || id === 'trade')).toEqual([]);
    }
    expect(new CreationFlow(country(), Creation.catalog()).steps().map(s => s.id)).toContain('before');
  });
});
