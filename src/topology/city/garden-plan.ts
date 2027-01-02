import type { Point } from 'kyr-cartographer';
import { Squares, type Rect } from './squares';

// The king's gardens whole, at their true size (DR-751, DR-753, OR-14423): on which squares one walks on each of their
// floors, and the measures that those who lay them out in stone and leaf have with them. The grove of the falls lies
// in their north-east corner; from there the walk goes by the yew alley to the kings, up the long stair to the Rose
// Terrace, down into the labyrinth, over the stream to the aviary, and home by the gate of the court.
export class GardenPlan {
  static readonly size: Point = [122, 122];
  static readonly storey = 3.4;
  static readonly grove: Point = [88, 0];
  static readonly kings = { at: [47, 24], wide: 14, ring: 10.5, many: 10 } as const;
  static readonly alley: Rect = [60, 23, 29, 2];
  static readonly terrace: Rect = [2, 43, 62, 12];
  static readonly landing: Rect = [2, 40, 43, 3];
  static readonly labyrinth = { at: [5, 65], wide: 56, tall: 44, each: 4, rings: 5, high: 2 } as const;
  static readonly house: Rect = [24, 83, 5, 4];
  static readonly mirror: Rect = [31, 83, 8, 3];
  static readonly door: Rect = [60, 86, 22, 3];
  static readonly aviary = { at: [95, 80], wide: 13.6, within: 9.5, trunk: 1.6 } as const;
  static readonly lake = { at: [81, 106], wide: 12, deep: 8.5 } as const;
  static readonly gate: Rect = [120, 60, 2, 6];
  // The stream, from where it leaves the grove to the lake; and how wide it is to either side.
  static readonly stream: readonly Point[] = [[107, 30], [105, 36], [98, 41], [84, 50], [71, 61], [68, 74], [68, 88],
    [72, 99]];
  static readonly half = 1.6;
  static readonly stones: readonly Rect[] = [[86, 43, 12, 3], this.door];
  static readonly trees: readonly Point[] = [[112, 36], [116, 46], [103, 49], [92, 34], [89, 40], [113, 55], [97, 101],
    [104, 113], [111, 102], [116, 112], [99, 111], [107, 107]];
  static readonly stairs = { long_stair: [45, 40, 14, 3], rose_stair: [54, 55, 4, 7], first_turn: [92, 90, 5, 2],
    second_turn: [92, 68, 5, 2], third_turn: [92, 90, 5, 2] } as const satisfies Readonly<Record<string, Rect>>;
  // The beds of the Rose Terrace.
  static readonly beds: readonly Rect[] = [5, 14, 23, 32, 41].map((x): Rect => [x, 46, 6, 2]);
  static in([x, y, w, h]: Rect, [a, b]: Point): boolean { return a >= x && a < x + w && b >= y && b < y + h; }
  static far([x, y]: Point, [a, b]: Point): number { return Math.hypot(x - a, y - b); }
  // Where each king stands, or would: the last but two of them has not come yet.
  static king(nth: number): Point {
    const { at: [x, y], ring, many } = this.kings, turn = (nth + 0.5) / many * 2 * Math.PI;
    return [x + Math.cos(turn) * ring, y + Math.sin(turn) * ring];
  }
  // How far a place is from the middle of the stream.
  static off([x, y]: Point): number {
    return Math.min(...this.stream.slice(1).map(([c, d], i) => {
      const [a, b] = this.stream[i]!, along = ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2);
      const part = Math.max(0, Math.min(1, along));
      return Math.hypot(x - a - (c - a) * part, y - b - (d - b) * part);
    }));
  }
  // The squares of a floor; those of the grove are its own, and are told elsewhere.
  static floor(nth: number): Rect[] {
    const [wide, tall] = this.size, on: Rect[] = [];
    for (let y = 1; y < tall - 1; y++) {
      for (let x = 1; x < wide - 1; x++) { if (this.walked(nth, [x + 0.5, y + 0.5])) { on.push([x, y, 1, 1]); } }
    }
    return new Squares(this.size, on).rects();
  }
  private static walked(nth: number, at: Point): boolean {
    const { aviary, stairs, terrace, landing, beds } = this, far = this.far(at, aviary.at);
    if (nth === 0) { return this.ground(at); }
    if (nth === 1 && (this.in(stairs.long_stair, at) || this.in(stairs.rose_stair, at) || this.in(landing, at)
      || this.in(terrace, at) && !beds.some(b => this.in(b, at)))) { return true; }
    return far > aviary.within && far < aviary.wide - 0.3;
  }
  private static ground(at: Point): boolean {
    const { stones, lake, trees, stairs, alley, kings, labyrinth, aviary } = this, [x, y] = at;
    // The clipped hedge beside the way up to the terrace stops one as a wall does.
    if (this.in([54, 34, 1, 7], at)) { return false; }
    if ([alley, stairs.long_stair, stairs.rose_stair, [55, 34, 7, 6], [59, 40, 3, 3], [3, 62, 61, 3]]
      .some(r => this.in(r as Rect, at)) || stones.some(r => this.in(r, at) && x > 61)) { return true; }
    if (this.far(at, kings.at) < kings.wide) {
      return !Array.from({ length: kings.many }, (_, i) => this.king(i)).some(k => this.far(k, at) < 1.1);
    }
    const [l, t] = labyrinth.at;
    if (this.in([l, t, labyrinth.wide, labyrinth.tall], at)) { return !this.hedged([x - l, y - t]) && this.hearted(at);
    }
    // Past the stream there is the lawn, the lake, the wood and the aviary, which is shut but for two doors.
    const far = this.far(at, aviary.at), door = x < 95 ? y > 85 && y < 89 : y > 74 && y < 78;
    return y > 29 && y < 120 && (x < 120 || this.in(this.gate, at)) && this.past(at) && this.off(at) > this.half + 0.5
      && far > aviary.trunk + 0.7
      && (far < aviary.wide - 0.3 || far > aviary.wide + 0.9 || door) && !trees.some(tree => this.far(tree, at) < 1.3)
      && Math.hypot((x - lake.at[0]) / lake.wide, (y - lake.at[1]) / lake.deep) > 1.05;
  }
  private static hearted(at: Point): boolean { return !this.in(this.house, at) && !this.in(this.mirror, at); }
  // To the east of the stream; and on the west of it, where it comes out of the grove.
  private static past([x, y]: Point): boolean {
    const line = this.stream, nth = line.findIndex(([, b]) => b > y), [a, b] = nth > 0 ? line[nth - 1]! : line.at(-1)!;
    const [c, d] = nth > 0 ? line[nth]! : line.at(-1)!;
    return x > (d === b ? a : a + (c - a) * (y - b) / (d - b)) || y < 48 && x > 84;
  }
  // Whether a hedge of the labyrinth stands on a square of it: five rings, a door through each, and one straight way
  // from its heart to the east, which shuts every ring there, so that one goes round by the west each time.
  static hedged([u, v]: Point): boolean {
    const { wide, tall, each, rings } = this.labyrinth, [i, j] = [Math.floor(u), Math.floor(v)];
    const deep = Math.min(i, wide - 1 - i, j, tall - 1 - j);
    if (i > 38 && j > 19 && j < 25) { return j === 20 || j === 24; }
    if (deep % each || deep >= each * rings) { return false; }
    return !([[49, 0, 4], [12, 4, 3], [36, 35, 3], [26, 12, 3], [20, 27, 3]] as const)
      .some(([from, row, many]) => j === row && i >= from && i < from + many);
  }
  static hedges(): Rect[] {
    const { at: [l, t], wide, tall } = this.labyrinth, on: Rect[] = [];
    for (let v = 0; v < tall; v++) { for (let u = 0; u < wide;
    u++) { if (this.hedged([u, v])) { on.push([l + u, t + v, 1, 1]); } } }
    return new Squares(this.size, on).rects();
  }
}
