import { describe, expect, it } from 'bun:test';
import { GoldRounds } from './support/gold-rounds';

// The gold never goes round, over many lives (OR-2430; the owner's play of 1 December, a softlock: "stuck in some
// infinite loop following the gold"). Twenty lives on s0 made as creation makes them, each followed by the page's leads
// alone for eighty moves: no two places between which the company is led back and forth more than twice with nothing
// happened between, and never a page that leads nothing without saying what stands (a frontier). A census held at
// zero: each lead reads one target from every place, or a frontier the page names (AimLeading.rest, Guarded.dreaded,
// AimLeading.ahead). And at every turn the gold keeps its contract (GoldRounds.breach, OR-8752).
// The first ten lives here, the second ten in test/gold-rounds-b.test.ts: one test of twenty had
// taken eight and a half minutes, the last shard of every run waiting on it (12 December). CI's suite and the night's.
describe('the gold over twenty lives, the first ten', () => {
  it('never goes round between two places, nor stops without a word', async () => {
    const found: string[] = [];
    for (let i = 0; i < 10; i++) {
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
// on owner10, the commoner's own calling, is ended in the pump-room at 34 moves, led there by the gold (OR-8981). The
// hero ranger's walk comes to a frontier said at 108 moves, the drowned stair's foot (the same before OR-8850's
// change), so the old stop at 142 it was walked past is not this life's: what is held is the contract, never a
// silent stop nor a round.
describe('the gold on seed owner10, a ranger from the oubliette', () => {
  it('leads on for 160 moves, round nowhere and silent nowhere', async () => {
    const r = await GoldRounds.walk({ seed: 'owner10', standing: 'hero', calling: 'ranger',
      opening: 'oubliette' }, 160);
    expect(r.places[0]).toBe('region__s1_oubliette_pit');
    expect([r.stopped, r.rounds, r.breaches]).toEqual([undefined, [], []]);
    expect(r.places.length).toBeGreaterThan(100);
  }, 240000);
});
