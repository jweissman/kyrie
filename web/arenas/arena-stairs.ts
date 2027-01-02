import { GroundHeights, type Point } from 'kyr-cartographer';
import { ArenaEye } from './arena-eye';
import type { Arena, Flight } from './arena-types';

// The stairs of a storey, up from it and down from it: whoever is on one is as high as the step they stand on
// (OR-14325), and belongs to the one storey or the other by that alone, which nothing that is seen goes by.
export class ArenaStairs {
  // How much of the way to the other storey is gone before it is that one they are on: a little more than half, so that
  // whoever turns about in the middle does not go to and fro between them.
  static readonly over = 0.55;
  private readonly all: readonly Flight[];
  private readonly up: number;
  // The ground itself, where that rises and falls; a stair on it goes by its own steps.
  readonly ground?: GroundHeights;
  constructor({ storeyed }: Pick<Arena, 'storeyed'>) {
    this.up = storeyed?.up ?? 0;
    if (storeyed?.ground) { this.ground = new GroundHeights(storeyed.ground); }
    this.all = (storeyed?.stairs ?? []).filter(s => s.from === this.up || s.to === this.up);
  }
  on([x, y]: Point): Flight | undefined {
    return this.all.find(({ at: [l, t, w, h] }) => x > l && x < l + w && y > t && y < t + h);
  }
  // How far up one of them a place is, from 0 at its foot to 1 at its head.
  static part({ at: [l, t, w, h], up }: Flight, [x, y]: Point): number {
    const part = [(x - l) / w, (y - t) / h, (l + w - x) / w, (t + h - y) / h][up]!;
    return Math.min(1, Math.max(0, part));
  }
  // The stair that is seen at some point of the page, and where somebody goes who takes it: a step past its other end.
  // at: where that point is at a height.
  seen(square: (up: number) => Point): { up: number; at: Point } | undefined {
    for (const flight of this.all) {
      const { at: [l, t, w, h], up, from, to } = flight, goes = from === this.up;
      // One that goes down is seen through the floor where that is open for it, and nowhere else.
      if (!goes && this.on(square(this.up)) !== flight) { continue; }
      for (let i = 0; i <= ArenaStairs.looks; i++) {
        const part = i / ArenaStairs.looks, [x, y] = square(from + (to - from) * part);
        if (this.on([x, y]) !== flight || Math.abs(ArenaStairs.part(flight, [x, y]) - part) > 1 / ArenaStairs.looks) {
          continue;
        }
        const [a, b] = ArenaStairs.ways[up], off = goes ? 1 : -1;
        return { up: this.other(flight), at: [l + w / 2 + a * off * (w / 2 + 1), t + h / 2 + b * off * (h / 2 + 1)] };
      }
    }
    return undefined;
  }
  private static readonly looks = 20;
  private static readonly ways = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
  // How high a place is over the floor of the storey, in squares; less than nothing on the way down.
  lift(at: Point): number {
    const flight = this.on(at);
    return flight ? flight.from + (flight.to - flight.from) * ArenaStairs.part(flight, at) - this.up
      : this.ground ? this.ground.at(at) - this.up : 0;
  }
  // How far off any floor a place on a stair is: from 0 at either end to 1, which it is for the most of it.
  off(at: Point): number {
    const flight = this.on(at), part = flight ? ArenaStairs.part(flight, at) : 0;
    return Math.min(1, 5 * part, 5 * (1 - part));
  }
  // The stair by which a place is the other storey's.
  past(at: Point): Flight | undefined {
    const flight = this.on(at);
    return flight && Math.abs(this.lift(at)) > ArenaStairs.over * (flight.to - flight.from) ? flight : undefined;
  }
  // How high the other end of one is.
  other({ from, to }: Flight): number { return from === this.up ? to : from; }
  leads(id: string): boolean { return this.all.some(s => s.id === id); }
  // On ground that leans they are slower by how steep it is, up it and down it alike.
  private static going([a, b]: Point): number { return 1 / Math.hypot(1, 0.8 * a, 0.8 * b); }
  // How much of their pace whoever is there keeps, so that nothing goes faster over the page on a stair than on a
  // floor: a little less than that, since what is about them comes nearer too, or goes further off (near).
  private static readonly near = 0.88;
  pace(at: Point): number {
    const flight = this.on(at);
    if (!flight) { return this.ground ? ArenaStairs.going(this.ground.lean(at)) : 1; }
    const { at: [, , w, h], up, from, to } = flight, steep = (to - from) / (up % 2 ? h : w) * ArenaEye.rise;
    const [x, y] = ArenaStairs.ways[up];
    return ArenaStairs.near / Math.max(1, Math.hypot(x, y - steep));
  }
}
