import { describe, expect, it } from 'bun:test';
import { GoldRounds } from './support/gold-rounds';
import { HonestPlayer } from './support/honest-player';
import { AdventureCensus } from '../scripts/adventure-census';
import kept from '../ratchets.json';

// The corpus entered (OR-8125, the census's third count beside test/small/adventure-census's): on each reference seed a
// hero warrior, thief and mage and a commoner, each followed by the page's leads alone, and whether each is drawn into
// an adventure of the hex within a hundred moves: gone into, a place of its own stood in (AdventureCensus.inside), not
// its way in alone. The first hour is the barrow's, and the town leads on from the first homecoming, so that a life is
// in one on its second or third expedition. The adventures entered on a seed are held by a ratchet that only rises.
// Read before the town led from the homecoming (28 December, enter-1228): of the nine heroes one was in an adventure by
// its hundredth move, and four never were, in lives of 43 to 247 moves.
describe('the corpus entered by led lives on the reference seeds', () => {
  const ledger = kept as unknown as Record<string, { value: number }>, moves = 100;
  const lives = [['hero', 'warrior'], ['hero', 'thief'], ['hero', 'mage'], ['commoner', '']] as const;
  // One life followed until it is in an adventure, or its moves are done.
  const led = async (seed: string, standing: string, calling: string) => {
    const { host, life } = await GoldRounds.begun({ seed, standing, calling }), s = host.played!, c = s.campaign;
    const h = new HonestPlayer(s), at = () => c.world.one('at', 'party') ?? '';
    for (let n = 0; n < moves && c.running && !AdventureCensus.inside(at()); n++) { if (!(await h.step())) { break; } }
    return { life, at: at(), into: AdventureCensus.inside(at()) };
  };
  for (const seed of AdventureCensus.seeds) {
    it(`${seed}: each life is in an adventure within a hundred moves, and no fewer are entered than kept`, async () => {
      const entered = new Set<string>(), left: string[] = [];
      for (const [standing, calling] of lives) {
        const r = await led(seed, standing, calling);
        if (r.into) { entered.add(r.into); } else { left.push(`${r.life}: at ${r.at}`); }
      }
      expect(left).toEqual([]);
      expect(entered.size).toBeGreaterThanOrEqual(ledger[`adventure-census.${seed}.entered`]!.value);
    }, 600000);
  }
});
