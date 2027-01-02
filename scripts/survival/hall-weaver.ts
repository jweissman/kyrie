import type { HallFight } from '../../src/survival/hall-fight';
import type { Ground, Place } from '../../src/survival/hall-types';
import { HallEyes } from './hall-eyes';

// A way that one weaves: how far out from the middle of it, and which way round.
interface Way { out: number; round: 1 | -1 }

// A hand that aims and moves (OR-14346): it goes round a place as the one that circles does, but looks a second ahead,
// and goes the other way round, or nearer in or further out, before it comes to a blow that is up, to a stone in the
// air, or into the thick of them. It is no cleverer than that. Where the floor is less deep than its round is wide,
// it goes round as far out as there is room: on the quay it ran into the recess of a door, and stood there (OR-14437).
export class HallWeaver {
  private static readonly outs = [3, 5, 7.5, 10] as const;
  private static readonly step = 0.12;
  private static readonly looks = 9;
  // In how many ways about the middle it looks for room, how far on each time, in squares, and how wide the room is
  // that it wants to each side of it.
  private static readonly room = { ways: 64, step: 0.25, wide: 0.9 } as const;
  private readonly far: readonly number[];
  private way: Way = { out: 5, round: 1 };
  constructor(private readonly ground: Ground, private readonly middle: Place) {
    const { ways } = HallWeaver.room;
    this.far = Array.from({ length: ways }, (_, i) => this.goes(i * 2 * Math.PI / ways));
  }
  // How far one could go straight out from the middle that way, with room to each side.
  private goes(turn: number): number {
    const { middle: [x, y] } = this, { step, wide } = HallWeaver.room, most = Math.max(...HallWeaver.outs);
    for (let far = step; far <= most; far += step) {
      const at: Place = [x + Math.cos(turn) * far, y + Math.sin(turn) * far], [a, b] = this.ground.stood(at, wide);
      if (Math.hypot(a - at[0], b - at[1]) > 0.05) { return far - step; }
    }
    return most;
  }
  private room(turn: number, out: number): number {
    const { ways } = HallWeaver.room, n = Math.round(turn / (2 * Math.PI) * ways) % ways;
    return Math.min(out, this.far[(n + ways) % ways]!);
  }
  // Which way to go now, for one at a place who goes so fast.
  aims(fight: HallFight, at: Place, pace: number): number {
    let best = this.way, least = Infinity, aim = 0;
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
      const aim = this.toward(at, way), by = pace * HallWeaver.step, later = i * HallWeaver.step;
      if (i === 1) { first = aim; }
      const to = this.ground.stood([at[0] + Math.cos(aim) * by, at[1] + Math.sin(aim) * by], 0.42);
      if (Math.hypot(to[0] - at[0], to[1] - at[1]) < by / 2) { cost += 2; }
      at = to;
      cost += HallEyes.harm(fight, at, later) + this.near(fight, at, later);
    }
    return { cost, first };
  }
  private toward([x, y]: Place, { out, round }: Way): number {
    const { middle: [mx, my] } = this, now = Math.atan2(y - my, x - mx), turn = now + round * Math.min(1, 3 / out);
    const far = this.room(turn, out);
    return Math.atan2(my + Math.sin(turn) * far - y, mx + Math.cos(turn) * far - x);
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
