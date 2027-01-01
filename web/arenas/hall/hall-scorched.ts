import type { Point } from 'kyr-cartographer';
import { FireParts } from '../../effects/spells/fire-parts';
import type { Piece } from '../../effects/spells/piece';
import { HallRats, type Rat } from './hall-rats';
import { HallTaken } from './hall-taken';

// Where whoever burns has run, the floor is scorched, and there are embers in it for a while. By the frame, since it
// is the way that they went.
export class HallScorched {
  private marks: { n: number; at: Point; since: number; large: number }[] = [];
  // How far one runs from one mark to the next, in squares; for how long a mark is seen, in seconds; and the most.
  private static readonly each = 0.7;
  private static readonly lasts = 5;
  private static readonly most = 60;
  clear(): void { this.marks = []; }
  on(ms: number, rats: ReadonlyMap<number, Rat>): void {
    for (const one of this.marks) { one.since += ms / 1000; }
    this.marks = this.marks.filter(one => one.since < HallScorched.lasts).slice(-HallScorched.most);
    for (const [n, rat] of rats) {
      if (rat.alight === undefined || rat.quenched !== undefined || rat.dead !== undefined) { continue; }
      const at = HallRats.seen(rat), last = this.marks.findLast(one => one.n === n);
      if (last && Math.hypot(last.at[0] - at[0], last.at[1] - at[1]) < HallScorched.each) { continue; }
      this.marks.push({ n, at, since: 0, large: 0.2 + 0.5 * HallTaken.of[rat.kind].round });
    }
  }
  pieces([l, t, r, b]: readonly [number, number, number, number]): Piece[] {
    const { lasts } = HallScorched, { soft, own } = FireParts;
    return this.marks.flatMap(({ n, at, since, large }): Piece[] => {
      if (at[0] < l || at[0] > r || at[1] < t || at[1] > b) { return []; }
      const far = large * 1.3, [x, y] = own(`scorch/${n}/${at[0].toFixed(1)}`);
      return [{ of: 'fireFloor', at, box: [-far, -far, far, far], form: [0, large, Math.max(0, 1 - since / 2), 0.6],
        self: [x, y, since, soft(since / 0.2) * (1 - soft((since - lasts + 2) / 2))] }];
    });
  }
}
