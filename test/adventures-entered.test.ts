import { describe, expect, it } from 'bun:test';
import { GoldRounds } from './support/gold-rounds';
import { AdventureCensus } from '../scripts/adventure-census';
import kept from '../ratchets.json';

// The corpus entered (OR-8125, the census's third count beside test/small/adventure-census's): on each reference seed a
// hero warrior, thief and mage and a commoner, each followed by the page's leads alone, and whether each is drawn into
// an adventure of the hex within a hundred and twenty moves: gone into, a place of its own stood in
// (AdventureCensus.inside), not its way in alone. The first hour is the barrow's, and the town leads on from the first
// homecoming. Eleven are in one by their 55th move and s0's thief at her 57th, on their second or third expedition: she
// goes back once for the barrow's crown, the aim she took up at its door.
// The adventures entered on a seed are held by a ratchet that only rises.
// Read before the town led from the homecoming (28 December, enter-1228): of the nine heroes one was in an adventure by
// its hundredth move, and four never were, in lives of 43 to 247 moves.
describe('the corpus entered by led lives on the reference seeds', () => {
  const ledger = kept as unknown as Record<string, { value: number }>, moves = 120;
  const lives = [['hero', 'warrior'], ['hero', 'thief'], ['hero', 'mage'], ['commoner', '']] as const;
  for (const seed of AdventureCensus.seeds) {
    it(`${seed}: each life is in an adventure within a hundred and twenty moves, and no fewer are entered than kept`, async () => {
      const entered = new Set<string>(), left: string[] = [];
      for (const [standing, calling] of lives) {
        const r = await GoldRounds.until({ seed, standing, calling }, moves, p => !!AdventureCensus.inside(p));
        const into = AdventureCensus.inside(r.at);
        // Each life's furthest step toward an adventure, and the move it came to it (DR-385); of one that enters none,
        // where it stopped, after how many moves.
        const far = `${r.life}: ${r.step} at move ${r.since}${into ? `, ${into}` : `; stopped at ${r.at}, move ${r.moves}`}`;
        console.log(far);
        if (into) { entered.add(into); } else { left.push(far); }
      }
      expect(left).toEqual([]);
      expect(entered.size).toBeGreaterThanOrEqual(ledger[`adventure-census.${seed}.entered`]!.value);
    }, 600000);
  }
});
