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
// mark and no gold, and nothing gilds the way back out (the lead's ruling, 15 November). At Mistlake's speaking door,
// push, pull and listen spent and the letters over it read, the four had been the way out to the woods, a wait and a
// spell, the riddle's words buried in the rest.
describe('the speaking door, its safe tries spent', () => {
  it('leads with its words, grave and never gold, and not with the way out', async () => {
    const s = await DrawnWorld.start('a1', { origin: 'order', party: [{ name: 'Hamo', raceId: 'human',
      classId: 'cleric', backgroundId: 'doctor' }] }, NodeBundleSource.shared);
    // On the earned stage (OR-1245): the map and the lenses are hidden until earned, and this walks with them.
    Earned.grant(s.campaign);
    const walk = await RunnerWalk.run(new Runner(s), 'straight', 12, 1);
    // Before, the door's own safe tries are its gold (look, push, listen); after, nothing is.
    // (The door's tries by what they do, under the look at it that opens them (TB-12): once done by that look, worded
    // "look at the speaking door", they pushed. Opening it takes a turn of the walk's, no time.)
    // Spent on every page of its question, not only off the first (OR-9020: its More… is a row of the page now,
    // marked by the fold of what is ahead, the gold of a try still to come among it).
    const said = walk.turns.find(t => t.offer.primary.some(o => /^Press the word/.test(o.label))
      && !RunnerOffer.flat([...t.offer.primary, ...t.offer.rest ?? []])
        .some(o => /^(push|listen|look_closely)\(region__w2_riddle\b/.test(RunnerOffer.act(o))))!;
    expect(said).toBeDefined();
    const words = said.offer.primary.filter(o => /^Press the word/.test(o.label));
    expect(words.length).toBeGreaterThanOrEqual(2);
    expect(words.every(o => o.marks.includes('grave') && !o.aspects.includes('undertaking'))).toBe(true);
    expect(said.offer.primary.filter(o => o.aspects.includes('undertaking'))).toEqual([]);
    // And the turn is led, not lost: its four act on that step (Said.led), gold or not (US-07).
    expect(words.every(o => said.led?.includes(RunnerOffer.act(o)))).toBe(true);
    expect(RunnerWalk.lostIndices(walk)).not.toContain(walk.turns.indexOf(said));
    // Not gold, and still the step: the aim's next step is the door, the old writing beyond it (US-07, PB-16b).
    const c = s.campaign, glance = Narrator.leaf(c, ScreenModel.build(c)).glance!;
    expect(glance.lead).toEqual({ aim: 'origin__errand', source: 'barred', next: ['region__w2_riddle'] });
  }, 120000);
});
