import { describe, expect, it } from 'bun:test';
import { GoldRounds } from './support/gold-rounds';

// The gold never goes round, over many lives (OR-2430; the owner's play of 1 December, a softlock: "stuck in some
// infinite loop following the gold"). Twenty lives on s0 made as creation makes them, each followed by the page's leads
// alone for eighty moves: no two places between which the company is led back and forth more than twice with nothing
// happened between, and never a page that leads nothing without saying what stands (a frontier). A census held at
// zero: each lead reads one target from every place, or a frontier the page names (AimLeading.rest, Guarded.dreaded,
// AimLeading.ahead). And at every turn the gold keeps its contract (GoldRounds.breach, OR-8752).
// The first five lives here, the others in -b, -d and -e: one test of twenty had taken eight and a half minutes, the
// last shard of every run waiting on it (12 December), and one of ten seventeen (26 December). CI's suite and the
// night's.
describe('the gold over twenty lives, the first five', () => {
  it('never goes round between two places, nor stops without a word', async () => {
    const found: string[] = [];
    for (let i = 0; i < 5; i++) {
      const r = await GoldRounds.walk(i, 80);
      found.push(...r.rounds.map(x => `${r.life}: ${x}`), ...r.stopped ? [`${r.life}: ${r.stopped}`] : [],
        ...r.breaches.map(x => `${r.life}: ${x}`));
    }
    expect(found).toEqual([]);
  }, 900000);
});
// The owner's kind of life on seed owner10 (OR-8094; the owner, 9 December: gold paths that "go in circles or else
// just peter out"): a commoner ranger set out from the oubliette, the gold followed from the first scene by the page's
// leads alone (HonestPlayer). At 142 moves it had stopped at the stair under the fallen stones, nothing led and
// nothing said: the root cellar of the glasshouse in the old woods had stood for the town, and the way out of the
// woods gone down the seam to the stair (the fragment: test/small/gold-out-townward). Walked 160 moves, beside the
// twenty so as to start no world file more, it never stops without a frontier said, never leads round (HonestPlayer
// throws), and never goes to and fro between two places.
// Since OR-8850 a commoner takes no heroic calling, so the owner's commoner ranger is a hero ranger here; a commoner
// on owner10, the commoner's own calling, had been ended in the pump-room at 34 moves, led there by the gold (OR-8981,
// held below). The
// hero ranger's walk comes to a frontier said at 108 moves, the drowned stair's foot (the same before OR-8850's
// change), so the old stop at 142 it was walked past is not this life's: what is held is the contract, never a
// silent stop nor a round.
// Re-pinned 25 December (run2c-1225, OR-10022), 100 to 70: Wenna down by the pump-room at 55 moves, Aldith at 6, every
// way out of the haulage goes past a band the company reckons it could lose to (the slump, the swift hound, the bats
// on the winze's way); the care had carried her up through one of them, and carries her into none now, saying what
// stands, so the walk comes to that frontier at 73 moves, in the Delvers' hall. And 70 to 60, 28 December (DR-397): led
// to the hard fights she should win, she falls in one at 66 moves, said to be hard on its row.
describe('the gold on seed owner10, a ranger from the oubliette', () => {
  it('leads on for 160 moves, round nowhere and silent nowhere', async () => {
    const r = await GoldRounds.walk({ seed: 'owner10', standing: 'hero', calling: 'ranger',
      opening: 'oubliette' }, 160);
    expect(r.places[0]).toBe('region__s1_oubliette_pit');
    expect([r.stopped, r.rounds, r.breaches]).toEqual([undefined, [], []]);
    expect(r.places.length).toBeGreaterThan(60);
  }, 240000);
});
// A commoner on owner10 (OR-8981): the commoner's own calling since OR-8850, four hit points and a knife, Wenna with
// her. The gold had led her from the haulage way into the pump-room, whose spiders lie in wait and spring on a company
// with no keen eyes, and they ended her at 34 moves: the way in was reckoned by nothing (a band that lies in wait was
// not read as falling on whoever comes in), and as met at the door, not as sprung on her (one fight in sixty, where
// sprung it is one in sixteen). Reckoned as the assault it is (DangerSense.assault, Provocation.arrival), the way in
// is a fight that could end her, never gold, and the gold keeps its contract. Since 28 December she comes to that way a
// second time with nothing else left, the page saying "your aim's way, at a risk" and a hard fight, with no gold on it;
// the walker takes it and falls there, which is hers to choose and not the gold's (Rounds.ended).
describe('the gold on seed owner10, a commoner from the oubliette', () => {
  it('leads her by the gold into no fight that ends her, for 160 moves', async () => {
    const r = await GoldRounds.walk({ seed: 'owner10', standing: 'commoner', calling: '', opening: 'oubliette',
      reason: 'map' }, 160);
    expect(r.places[0]).toBe('region__s1_oubliette_pit');
    expect({ ended: r.ended, stopped: r.stopped, rounds: r.rounds, breaches: r.breaches })
      .toEqual({ ended: false, stopped: undefined, rounds: [], breaches: [] });
  }, 240000);
});
