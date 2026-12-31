import '../../src/boot/preload';
import { FirstHour } from '../../test/support/first-hour';

// Which lives stand after their first hour, led by the page alone (OR-11007): every calling on each world asked, walked
// as the first-hour pins walk one (FirstHour.walk), its fights fought to their end. Said a life to a line: how it
// stands, after how many moves, and where; then how many fell.
//   bun scripts/census/first-hours.ts [--moves=50] [s0 s1 s4 …]
export class FirstHours {
  static readonly callings = ['warrior', 'mage', 'thief', 'cleric', 'ranger', 'monk'];
  static async read(seeds: string[], moves: number): Promise<{ lives: number; fell: number }> {
    let lives = 0, fell = 0;
    for (const seed of seeds) {
      for (const calling of this.callings) {
        const h = await FirstHour.walk(calling, moves, false, seed);
        lives++;
        fell += Number(!h.standing);
        console.log(`${seed} ${calling}: ${h.standing ? 'stands' : 'fell'} after ${h.places.length}, at `
          + `${h.places.at(-1) ?? '?'}, ${h.hp.join(' of ')}`);
      }
    }
    return { lives, fell };
  }
  static async main(args: string[]): Promise<void> {
    const moves = Number(args.find(a => a.startsWith('--moves='))?.slice(8) ?? 50);
    const seeds = args.filter(a => !a.startsWith('--')), { lives, fell } = await this.read(seeds.length ? seeds : ['s0'], moves);
    console.log(`${fell} of ${lives} fell within ${moves} moves`);
  }
}
if (import.meta.main) { await FirstHours.main(process.argv.slice(2)); }
