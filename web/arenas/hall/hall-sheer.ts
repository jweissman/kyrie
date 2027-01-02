import { GroundHeights, Runs, type GroundTold, type Pointed } from 'kyr-cartographer';
import type { Ground, Place } from '../../../src/survival/hall-types';
import { ArenaGround } from '../arena-ground';

type Grid = Readonly<Record<'wide' | 'tall' | 'fine', number>> & { step: readonly number[] };

// Ground of several heights with sheer edges between them (HallJoined), as a fight has it: nobody steps over an edge;
// what is loosed goes straight from the breast of one to the breast of another, over whatever is lower than that; and
// it is slower going on a stair.
export class HallSheer {
  // By how much the ground differs across one point of it that is an edge; and at how much of a slope it is a stair.
  private static readonly edge = 0.4;
  private static readonly stair = 0.3;
  // How high over the floor a breast is; and nobody reaches another who is so much higher or lower and as near as this.
  private static readonly breast = 1.3;
  private static readonly near = { up: 1, far: 1.9 } as const;
  // How much of their pace anybody keeps on a stair.
  private static readonly climbs = 0.72;
  private static readonly wall = 99;
  // What is so low is flown over, in squares.
  private static readonly low = 0.6;
  // What of a place would be stepped off, or up against, is as good as a wall.
  static stops(step: Uint8Array, { wide, tall, fine }: Omit<Grid, 'step'>, told: GroundTold): void {
    const high = new GroundHeights(told), by = 1 / (told.fine ?? 1), { edge } = this;
    for (let s = 0; s < step.length; s++) {
      if (step[s]) { continue; }
      const x = Math.floor((s % (wide * fine) + 0.5) / fine / by) * by;
      const y = Math.floor((Math.floor(s / (wide * fine)) + 0.5) / fine / by) * by;
      if (x + by > wide || y + by > tall) { continue; }
      const [a, b, c, d] = [high.at([x, y]), high.at([x + by, y]), high.at([x, y + by]), high.at([x + by, y + by])];
      if (Math.max(a, b, c, d) - Math.min(a, b, c, d) > edge) { step[s] = 1; }
    }
  }
  // Where a bolt is stopped: as a step is, but for whatever is low, which it goes over.
  static flies({ step, wide, tall, fine }: Grid, pointed: readonly Pointed[] = []): readonly number[] {
    const grid = Runs.laid(step, wide * tall * fine ** 2), across = wide * fine;
    for (const { what, high = 1, at: [l, t, w, h] } of pointed) {
      if (what !== 'thing' || high >= this.low) { continue; }
      for (let y = Math.round(t * fine); y < (t + h) * fine; y++) {
        grid.fill(0, y * across + Math.round(l * fine), y * across + Math.round((l + w) * fine));
      }
    }
    return Runs.of(grid);
  }
  private readonly heights: GroundHeights;
  // How high what there is at each point goes; and whether it is a stair there.
  private readonly tops: Float32Array;
  private readonly steps: Uint8Array;
  private readonly across: number;
  private readonly fine: number;
  // step: where a bolt is stopped.
  constructor({ wide, tall, fine, step }: Grid, told: GroundTold) {
    const { wall, stair } = HallSheer, stops = Runs.laid(step, wide * tall * fine ** 2);
    const heights = new GroundHeights(told);
    [this.heights, this.across, this.fine] = [heights, wide * fine, fine];
    this.steps = new Uint8Array(stops.length);
    this.tops = Float32Array.from(stops, (shut, s) => {
      if (shut) { return wall; }
      const at = [(s % this.across + 0.5) / fine, (Math.floor(s / this.across) + 0.5) / fine] as const;
      const lean = Math.hypot(...heights.lean(at));
      if (lean > stair && lean < 1) { this.steps[s] = 1; }
      return heights.at(at);
    });
  }
  private point([x, y]: Place): number { return Math.floor(y * this.fine) * this.across + Math.floor(x * this.fine); }
  high(at: Place): number { return this.heights.at(at); }
  slows(at: Place): number { return this.steps[this.point(at)] ? HallSheer.climbs : 1; }
  // Whether one could be struck from the other.
  clear([x, y]: Place, [a, b]: Place): boolean {
    const from = this.high([x, y]), to = this.high([a, b]), far = Math.hypot(a - x, b - y);
    const { near, breast } = HallSheer, many = Math.ceil(far * 4);
    if (Math.abs(to - from) > near.up && far < near.far) { return false; }
    for (let i = 1; i < many; i++) {
      const part = i / many, top = this.tops[this.point([x + (a - x) * part, y + (b - y) * part])];
      if (top === undefined || top > from + breast + (to - from) * part) { return false; }
    }
    return true;
  }
  // The ground as the rules ask it. walked: the same for whoever goes on it.
  static ground<G extends ArenaGround>(walked: G, grid: Grid, told: GroundTold): G & Ground {
    const sheer = new HallSheer(grid, told), air = new ArenaGround(grid);
    return Object.assign(walked, { treads: walked.clear.bind(walked), goes: air.clear.bind(air),
      clear: sheer.clear.bind(sheer), high: sheer.high.bind(sheer), slows: sheer.slows.bind(sheer) });
  }
}
