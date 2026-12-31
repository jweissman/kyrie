import { describe, expect, it } from 'bun:test';
import { GoldRounds } from './gold-rounds';
import { AdventureCensus } from '../../scripts/adventure-census';
import kept from '../../ratchets.json';

// The corpus entered (OR-8125, the census's third count beside test/small/adventure-census's): on each reference seed a
// hero warrior, thief and mage and a commoner, each followed by the page's leads alone, and whether each is drawn into
// an adventure of the hex within a hundred and twenty moves: gone into, a place of its own stood in
// (AdventureCensus.inside), not its way in alone. The first hour is the barrow's, and the town leads on from the first
// homecoming. Moves under the ground are not counted (GoldRounds.until): since an aim that waits leads on to the rest
// of its own site (OR-11621), s4's warrior spends most of its first hundred and twenty in the old workings, five fights
// and two levels, brings Osbert Tolley up from the shaft bottom, and only then has time for anything else. Each one's
// move is printed: the 21st to the 77th as last read, on their second or third expedition.
// The adventures entered on a seed are held by a ratchet that only rises.
// A life lost on the way, in a fight, is the dice's and no lead's: one of a seed's four at most (25 December: s4's
// thief and the one beside them, both of the first level, fell to a grey wolf in three rounds at the shaft head, where
// the page had said that it should be won).
// A life whose steps ran out while it cleared the deep of its own town is neither: s4's mage had been called stopped at
// the drowned stair's foot, its two levels fought through, the pump worked and the sluice waited out in 240 steps
// (28 December). Three of a seed's four at most, the one left saying whether the town leads on: a life begins in the
// village now, whose own deep under the church is the first thing it does (DR-510), and s0's warrior, mage and heir
// were each still at it when their steps ran out, its thief in the Lull by move 64. It had been two.
// Read before the town led from the homecoming (28 December, enter-1228): of the nine heroes one was in an adventure by
// its hundredth move, and four never were, in lives of 43 to 247 moves.
// Each life has a limit of its own, and each seed a file of its own (29 December): the four of s0 had one limit of ten
// minutes between them, and took eight to fourteen, as the runner was busy or not.
export class EnteredLives {
  static readonly moves = 120;
  static readonly lives = [['hero', 'warrior'], ['hero', 'thief'], ['hero', 'mage'], ['commoner', '']] as const;
  static on(seed: string): void {
    describe(`the corpus entered by led lives on ${seed}`, () => {
      const entered = new Set<string>(), read: string[] = [];
      const lost: string[] = [], busy: string[] = [];
      for (const [standing, calling] of EnteredLives.lives) {
        const who = `a ${standing}${calling && ` ${calling}`}`, life = { seed, standing, calling };
        it(`${who} who lives is in an adventure within a hundred and twenty moves`, async () => {
          const r = await GoldRounds.until(life, EnteredLives.moves, p => !!AdventureCensus.inside(p));
          const into = AdventureCensus.inside(r.at);
          // Each life's furthest step toward an adventure, and the move it came to it (DR-385); of one that enters
          // none, where it stopped, after how many moves.
          const far = `${r.life}: ${r.step} at move ${r.since}${into ? `, ${into}` : `; ${this.ended(r)} at ${r.at}, move ${r.moves}`}`;
          console.log(far);
          read.push(far);
          // A life stopped is its own red, and none of the others' (OR-14008: one had been read as four).
          const stopped = !into && !r.fell && !r.busy;
          if (into) { entered.add(into); } else if (!stopped) { (r.fell ? lost : busy).push(far); }
          expect(stopped ? far : undefined).toBeUndefined();
        }, 600000);
      }
      it('no fewer are entered than kept', () => {
        const ledger = kept as unknown as Record<string, { value: number }>;
        expect(read.length).toBe(EnteredLives.lives.length);
        expect(lost.length, lost.join('; ')).toBeLessThanOrEqual(1);
        expect(busy.length, busy.join('; ')).toBeLessThanOrEqual(3);
        expect(entered.size).toBeGreaterThanOrEqual(ledger[`adventure-census.${seed}.entered`]!.value);
      });
    });
  }
  private static ended(r: { fell?: boolean; busy?: boolean }): string {
    return r.fell ? 'fell' : r.busy ? 'busy below, last' : 'stopped';
  }
}
