import { describe, expect, it } from 'bun:test';
import { RunnerOffer } from '../src/cli/runner-offer';
import { DrawnWorld } from '../src/composition/drawn-world';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Runner } from '../src/cli/runner';
import { RunnerWalk } from '../src/cli/runner-walk';
import { Narrator } from '../src/presentation/narrator';
import { ScreenModel } from '../src/ui/screen-model';
import { Earned } from 'kyr-lang';

// At the place the followed aim names, its grave choices are its business: promoted into the four with their grave
// mark and no gold, and nothing gilds the way back out (the lead's ruling, 15 November). At Mistlake's speaking door
// the four had been the way out to the woods, a wait and a spell, the riddle's words buried in the rest.
describe('the speaking door', () => {
  it('leads with its words, grave and never gold, and not with the way out', async () => {
    const s = await DrawnWorld.start('a1', { origin: 'order', party: [{ name: 'Hamo', raceId: 'human',
      classId: 'cleric', backgroundId: 'doctor' }] }, NodeBundleSource.shared);
    // On the earned stage (OR-1245): the map and the lenses are hidden until earned, and this walks with them.
    Earned.grant(s.campaign);
    const walk = await RunnerWalk.run(new Runner(s), 'straight', 12, 1);
    // The page of its question, with a push, a listen and a closer look still to be tried at it: none of them is gold
    // either, for none does anything to the door (OR-12517).
    const said = walk.turns.find(t => t.offer.primary.some(o => /^Press the word/.test(o.label))
      && RunnerOffer.flat([...t.offer.primary, ...t.offer.rest ?? []])
        .some(o => /^push\(region__w2_riddle\b/.test(RunnerOffer.act(o))))!;
    expect(said).toBeDefined();
    const words = said.offer.primary.filter(o => /^Press the word/.test(o.label));
    expect(words.length).toBeGreaterThanOrEqual(2);
    expect(words.every(o => o.marks.includes('grave') && !o.aspects.includes('undertaking'))).toBe(true);
    expect(said.offer.primary.filter(o => o.aspects.includes('undertaking'))).toEqual([]);
    const tries = RunnerOffer.flat(said.offer.rest ?? []).filter(o => /\(region__w2_riddle\b/.test(RunnerOffer.act(o)));
    expect(tries.length).toBeGreaterThan(0);
    expect(tries.filter(o => o.aspects.includes('undertaking'))).toEqual([]);
    // And the turn is led, not lost: its four act on that step (Said.led), gold or not (US-07).
    expect(words.every(o => said.led?.includes(RunnerOffer.act(o)))).toBe(true);
    expect(RunnerWalk.lostIndices(walk)).not.toContain(walk.turns.indexOf(said));
    // Not gold, and still the step (Said.led, above); and past it by the twelfth turn, where pushes and listens at the
    // door had taken them, the aim's next step is the old writing in the hall beyond (US-07, PB-16b).
    const c = s.campaign, glance = Narrator.leaf(c, ScreenModel.build(c)).glance!;
    expect(glance.lead).toEqual({ aim: 'origin__errand', source: 'taught', next: ['region__w2_hall'] });
  }, 120000);
});
