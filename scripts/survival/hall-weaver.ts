import type { HallFight } from '../../src/survival/hall-fight';
import type { Ground, Place } from '../../src/survival/hall-types';
import { HallEyes } from './hall-eyes';

// A way that one weaves: how far out from the middle of it, and which way round; or to stand.
interface Way { out: number; round: 1 | -1 | 0 }
// What a hand would rather besides: to stand; to be close among them; or to take no harm,
// whatever else it gives up for that.
export type Likes = 'still' | 'near' | 'whole';

// A hand that aims and moves (OR-14346): it goes round a place as the one that circles does, but looks a second ahead,
// and goes the other way round, or nearer in or further out, before it comes to a blow that is up, to a stone in the
// air, or into the thick of them. It is no cleverer than that, but for what it likes.
export class HallWeaver {
  private static readonly outs = [3, 5, 7.5, 10] as const;
  private static readonly step = 0.12;
  private static readonly looks = 9;
  // How much worse a place may be before one who would rather stand leaves it.
  private static readonly stands = 4;
  private way: Way = { out: 5, round: 1 };
  constructor(private readonly ground: Ground, private readonly middle: Place, private readonly likes?: Likes) {}
  // Which way to go now, for one at a place who goes so fast; and nowhere, where it is better to stand.
  aims(fight: HallFight, at: Place, pace: number): number | undefined {
    let best = this.way, least = Infinity, aim: number | undefined = 0;
    if (this.likes === 'still') {
      const { cost } = this.cost(fight, at, { way: { out: 5, round: 0 }, pace });
      [best, least, aim] = [{ ...best }, cost - HallWeaver.stands, undefined];
    }
    for (const out of HallWeaver.outs) {
      for (const round of [1, -1] as const) {
        const way: Way = { out, round }, { cost, first } = this.cost(fight, at, { way, pace });
        const turns = (round === this.way.round ? 0 : 1) + (out === this.way.out ? 0 : 0.5);
        const all = cost + turns + Math.abs(out - 5) * 0.1;
        if (all < least) { [best, least, aim] = [way, all, first]; }
      }
    }
    this.way = best;
    return aim;
  }
  private cost(fight: HallFight, from: Place, { way, pace }: { way: Way; pace: number }):
  { cost: number; first: number } {
    let at = from, cost = 0, first = 0;
    for (let i = 1; i <= HallWeaver.looks; i++) {
      const aim = this.toward(at, way), by = way.round ? pace * HallWeaver.step : 0, later = i * HallWeaver.step;
      if (i === 1) { first = aim; }
      const to = this.ground.stood([at[0] + Math.cos(aim) * by, at[1] + Math.sin(aim) * by], 0.42);
      if (Math.hypot(to[0] - at[0], to[1] - at[1]) < by / 2) { cost += 2; }
      at = to;
      cost += HallEyes.harm(fight, at, later) + this.near(fight, at, later) + this.would(fight, at);
    }
    return { cost, first };
  }
  private toward([x, y]: Place, { out, round }: Way): number {
    const { middle: [mx, my] } = this, now = Math.atan2(y - my, x - mx), turn = now + round * Math.min(1, 3 / out);
    return Math.atan2(my + Math.sin(turn) * out - y, mx + Math.cos(turn) * out - x);
  }
  // What a place is to one who likes to be among them, or out of reach of them all.
  private would({ foes }: HallFight, [x, y]: Place): number {
    if (this.likes !== 'near' && this.likes !== 'whole') { return 0; }
    const far = this.likes === 'near' ? 2.6 : 1.4;
    const many = foes.filter(({ at: [a, b], round }) => Math.hypot(a - x, b - y) - round < far).length;
    return this.likes === 'near' ? -0.3 * Math.min(5, many) : 0.25 * many;
  }
  // How many would be at one there by then, each coming on a little.
  private near({ foes }: HallFight, [x, y]: Place, later: number): number {
    let many = 0;
    for (const { at: [a, b], round, pace } of foes) {
      const off = Math.hypot(a - x, b - y) - round - 0.42 - Math.min(0.5, pace * later * 0.3);
      if (off < 0.5) { many += off < 0.1 ? 0.5 : 0.25; }
    }
    return many;
  }
}
