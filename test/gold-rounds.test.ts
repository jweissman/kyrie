import { describe, expect, it } from 'bun:test';
import { GoldRounds } from './support/gold-rounds';
import { AdventureCensus } from '../scripts/adventure-census';
import kept from '../ratchets.json';

// The gold never goes round, over many lives (OR-2430; the owner's play of 1 December, a softlock: "stuck in some
// infinite loop following the gold"). Twenty lives on s0 made as creation makes them, each followed by the page's leads
// alone for eighty moves: no two places between which the company is led back and forth more than twice with nothing
// happened between, and never a page that leads nothing without saying what stands (a frontier). A census held at
// zero: each lead reads one target from every place, or a frontier the page names (AimLeading.rest, Guarded.dreaded,
// AimLeading.ahead). About five minutes: CI's suite and the night's (test/lanes.json).
describe('the gold over twenty lives', () => {
  it('never goes round between two places, nor stops without a word', async () => {
    const found: string[] = [];
    for (let i = 0; i < 20; i++) {
      const r = await GoldRounds.walk(i, 80);
      found.push(...r.rounds.map(x => `${r.life}: ${x}`), ...r.stopped ? [`${r.life}: ${r.stopped}`] : []);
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
describe('the gold on seed owner10, a commoner ranger from the oubliette', () => {
  it('leads on for 160 moves, round nowhere and silent nowhere', async () => {
    const r = await GoldRounds.walk({ seed: 'owner10', standing: 'commoner', calling: 'ranger' }, 160);
    expect(r.places[0]).toBe('region__s1_oubliette_pit');
    expect([r.stopped, r.rounds]).toEqual([undefined, []]);
    expect(r.places.length).toBeGreaterThan(142);
  }, 240000);
});
// The corpus entered (OR-8125, the census's third count beside test/small/adventure-census's): on each reference seed a
// commoner ranger and a hero warrior followed by the page's leads alone for 200 moves, the adventures whose way in the
// company stood at (installed: Frontier.province). Held by a ratchet that only rises. First read (10 December,
// census-1210): s0 none, s4 none, s7 one (tallow, the ranger's).
describe('the corpus entered by led lives on the reference seeds', () => {
  const ledger = kept as unknown as Record<string, { value: number }>;
  for (const seed of AdventureCensus.seeds) {
    it(`${seed}: no fewer adventures entered than kept`, async () => {
      const entered = new Set<string>();
      for (const [standing, calling] of [['commoner', 'ranger'], ['hero', 'warrior']] as const) {
        const r = await GoldRounds.walk({ seed, standing, calling }, 200);
        for (const id of AdventureCensus.entered(r.installed.map(id => ({ id })))) { entered.add(id); }
      }
      expect(entered.size).toBeGreaterThanOrEqual(ledger[`adventure-census.${seed}.entered`]!.value);
    }, 600000);
  }
});
