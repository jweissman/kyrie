import type { Point } from 'kyr-cartographer';
import type { Rect } from '../city/squares';

// A way on the ground: where its middle goes, and how wide it is from that.
export interface Lane { along: readonly Point[]; half: number }
// A house: its walls, each a square thick, from its first corner; which way its ridge goes; how many floors it has; its
// doors, and its own inner walls on each floor, in squares; the stair in it, and the side that goes up to; and whether
// nobody goes in.
export interface House { at: Rect; ridge: 'east' | 'south'; floors: 1 | 2; doors?: readonly Rect[]; inner?: readonly Rect[];
  above?: readonly Rect[]; stair?: { at: Rect; up: 0 | 1 | 2 | 3 }; shut?: true }

// Wending Cross, in squares from its north-west corner (DR-752, OR-14420): a green between three ways, where the west
// road comes over a brook. Its ground lies at 0; the rise behind the chapel, the inn's chambers and the mill's loft
// are all so high (up). Whoever walks there has their eyes at 1.5. What is drawn and where one goes are both read here.
export class WendingPlan {
  static readonly size: Point = [100, 80];
  static readonly up = 3;
  // How high the brook's water lies, and its bed; and how wide that is from its middle.
  static readonly water = -0.85;
  static readonly bed = -1.5;
  static readonly brook: Lane = { half: 1.9, along: [[41, -24], [41, -2], [40.5, 8], [38, 16], [36, 24], [37, 32],
    [36, 41], [33.5, 50], [31, 58], [28, 68], [29, 75], [28.5, 82], [30, 104]] };
  static readonly pond = [40.5, 4, 6.4, 4.4] as const;
  static readonly roads: readonly Lane[] = [
    { along: [[-24, 50], [0, 46], [14, 44.5], [28, 42.5], [36, 42], [44, 42]], half: 2 },
    { along: [[44, 42], [54, 36], [63, 31.6], [70.5, 29]], half: 1.7 },
    { along: [[44, 42], [52, 48.4], [60, 55], [67, 58.5]], half: 1.8 },
    { along: [[67, 58.5], [82, 60], [100, 62], [124, 60]], half: 2 },
    { along: [[70.5, 29], [70.6, 41], [67, 58.5]], half: 1.8 }];
  static readonly lanes: readonly Lane[] = [
    { along: [[50, 38.5], [47.5, 30], [47, 20]], half: 1.4 },
    { along: [[36, 12], [33, 13.5], [31, 26], [30, 38], [29, 42]], half: 1.2 },
    { along: [[57, 53.5], [56, 61], [50, 68], [38, 69], [28, 68.5], [17, 66], [9.5, 57], [8, 46]], half: 1.5 },
    { along: [[61, 32], [61, 25]], half: 1.2 }, { along: [[61.5, 28], [67, 27], [68, 20], [73, 18.5]], half: 1 },
    { along: [[93, 56], [93, 60]], half: 1.6 }, { along: [[87.5, 30], [89, 33], [93, 36], [93, 46]], half: 1.5 },
    { along: [[80, 18.5], [85, 14], [92, 10], [100, 8], [124, 4]], half: 1.1 },
    { along: [[87.5, 24], [85, 17]], half: 1.1 }, { along: [[51, 15], [55, 20], [60, 26]], half: 0.9 }];
  static readonly green: readonly Point[] = [[47.2, 42], [67.6, 32.4], [67, 54.4]];
  // The top of the rise, which goes on past the north-east corner; and how wide its flank is.
  static readonly rise: readonly Point[] = [[80, -30], [130, -30], [130, 18], [99, 21], [92, 24], [84, 24], [80, 21]];
  static readonly flank = 6;
  static readonly climbs = [{ id: 'chapel_steps', at: [73, 17, 7, 3], up: 0 }, { id: 'sheep_steps', at: [86, 24, 3, 7], up: 3 }] as const;
  // Where the brook is gone over: the bridge, the mill's sluice, and the slabs of the ford.
  static readonly over = { bridge: [32, 40, 8, 4], sluice: [34, 11, 9, 2], slabs: [23, 67, 11, 3] } as const;
  static readonly houses = {
    sheaf: { at: [73, 33, 15, 14], ridge: 'south', floors: 2, doors: [[73, 39, 1, 2], [87, 37, 1, 2]],
      inner: [[82, 34, 1, 5], [82, 41, 1, 5]], above: [[74, 42, 2, 1], [77, 42, 3, 1], [81, 42, 4, 1], [86, 42, 1, 1],
        [78, 34, 1, 8], [82, 34, 1, 8]], stair: { at: [77, 44, 5, 2], up: 0 } },
    stable: { at: [89, 46, 9, 7], ridge: 'east', floors: 1, doors: [[92, 46, 2, 1], [92, 52, 2, 1]] },
    chapel: { at: [56, 12, 10, 14], ridge: 'south', floors: 1, doors: [[60, 25, 2, 1]] },
    shop: { at: [38, 49, 10, 10], ridge: 'east', floors: 1, doors: [[43, 49, 2, 1], [41, 58, 2, 1]] },
    mill: { at: [42, 9, 10, 11], ridge: 'east', floors: 2, doors: [[46, 19, 2, 1], [42, 11, 1, 2]], stair: { at: [45, 16, 4, 2], up: 0 } },
    cottage_1: { at: [59, 62, 8, 6], ridge: 'east', floors: 1, shut: true },
    cottage_2: { at: [58, 71, 7, 6], ridge: 'east', floors: 1, shut: true },
    cottage_3: { at: [44, 72, 8, 6], ridge: 'east', floors: 1, shut: true },
    cottage_4: { at: [33, 73, 7, 5], ridge: 'east', floors: 1, shut: true },
    cottage_5: { at: [12, 70, 7, 6], ridge: 'south', floors: 1, shut: true },
  } as const satisfies Readonly<Record<string, House>>;
  // Low walls, and hedges, which nobody goes through: each by its two ends.
  static readonly walls: readonly (readonly [number, number, number, number])[] = [[50, 9, 72, 9], [50, 9, 50, 14],
    [50, 16, 50, 29], [50, 29, 60, 29], [62, 29, 71, 29], [71, 9, 71, 17], [71, 20, 71, 29],
    [90, 32, 98, 32], [98, 32, 98, 57], [88, 57, 92, 57], [94, 57, 98, 57], [88, 47, 88, 57]];
  static readonly hedges: readonly (readonly Point[])[] = [[[1, 43], [14, 41.3], [26.5, 39.6]], [[1, 49.2], [6, 48.6]],
    [[11, 48.2], [27, 45.7]], [[27, 18], [27, 36.5]], [[2, 18], [27, 18]], [[69.5, 64], [85, 64.6], [98, 65.6]],
    [[69.5, 64], [69.5, 78]]];
  static readonly trees: readonly (readonly [x: number, y: number, size: number])[] = [[33.4, 20, 1.3], [33.4, 29, 1.2],
    [33, 35.5, 1.1], [41, 26.6, 1.1], [41, 34.6, 1.2], [27.5, 51.5, 1.2], [26, 57.5, 1.1], [34, 78, 1], [23.5, 76, 1.1],
    [45, 24.5, 1], [43.4, 30.4, 1], [69.2, 14, 1.5], [83, 20, 0.9], [66, 48.6, 1.2],
    ...Array.from({ length: 12 }, (_, i) => [74 + i % 4 * 6 + Math.floor(i / 4) % 2 * 1.5, 68 + Math.floor(i / 4) * 4,
      0.85] as const)];
  // What stands on the ground and is gone round, each on so many squares; and where one stands to look at it.
  static readonly things: Readonly<Record<string, { on?: Rect; from: Point; facing: 0 | 1 | 2 | 3; up?: 1 }>> = {
    cross_stump: { on: [48, 41, 2, 2], from: [50.6, 42], facing: 2 }, pump: { on: [51, 44, 1, 1], from: [51.5, 43.4], facing: 1 },
    trough: { on: [53, 44, 3, 1], from: [54.5, 43.4], facing: 1 }, slab: { from: [56.6, 46.4], facing: 3 },
    wagon: { on: [62, 38, 3, 6], from: [61.3, 44.6], facing: 3 },
    chain: { from: [67.6, 42.6], facing: 2 }, bridge: { from: [41, 42], facing: 2 }, milestone: { on: [3, 48, 1, 1], from: [3.5, 47.4], facing: 1 },
    sheaf: { from: [72.3, 40], facing: 0 }, settle: { on: [74, 36, 1, 3], from: [75.6, 37.5], facing: 2 },
    coffin: { on: [46, 50, 1, 1], from: [45.4, 51.4], facing: 0 }, plate: { on: [62, 24, 1, 1], from: [61.5, 23.4], facing: 1 },
    bell_hatch: { on: [58, 24, 1, 1], from: [59.4, 23.4], facing: 2 }, mill_wheel: { from: [43.6, 14.5], facing: 2 },
    thorn: { from: [83.5, 21.5], facing: 3, up: 1 } };
  static readonly furniture: readonly Rect[] = [[75, 34, 3, 1], [79, 34, 1, 5], [75, 41, 2, 2], [78, 41, 2, 1], [84, 34, 2, 1],
    [58, 15, 3, 1], [62, 15, 2, 1], [58, 18, 3, 1], [62, 18, 2, 1], [58, 21, 3, 1], [62, 21, 2, 1], [60, 13, 2, 1],
    [39, 53, 5, 1], [39, 50, 1, 3], [45, 56, 2, 2], [45, 12, 3, 3], [90, 47, 1, 5], [95, 47, 2, 2], [96, 34, 1, 2]];
  static readonly people: Readonly<Record<string, readonly [x: number, y: number, facing: 0 | 1 | 2 | 3, up?: 1]>> = {
    the_cross: [51.5, 41.4, 0], at_the_bar: [80.7, 36.5, 2], by_the_chapel_door: [63.4, 23.3, 2], behind_the_counter: [41.5, 51.9, 1],
    on_the_tailboard: [63.4, 45, 1], mending_the_cloak: [61, 42.4, 2], by_the_bear: [58.2, 47.4, 0], the_bears_ring: [60.2, 47.2, 2],
    at_the_trough: [54.5, 46, 3], in_the_mill: [49.5, 14, 2], in_the_stable: [93.5, 49.4, 1], by_the_thorn: [85, 21.8, 1, 1],
    before_cottage_1: [62, 61.2, 3], before_cottage_2: [61, 70.2, 3], before_cottage_3: [48, 71.2, 3],
    before_cottage_4: [36.5, 72.2, 3], before_cottage_5: [15.5, 69.2, 3] };
  // The places of the life that are parts of it, by their names there; whoever is in none of them is on the green.
  static readonly parts: readonly { id: string; at: Rect }[] = [{ id: 'sheaf_taproom', at: [74, 34, 13, 12] },
    { id: 'chapel_room', at: [57, 13, 8, 12] }, { id: 'cobbet_room', at: [39, 50, 8, 8] },
    { id: 'mill_room', at: [43, 10, 8, 9] }, { id: 'road_out', at: [0, 40, 27, 10] }];
  // How far a place is from the middle of a way.
  static off(along: readonly Point[], x: number, y: number): number {
    let least = Infinity;
    for (let i = 0; i + 1 < along.length; i++) {
      const [a, b] = along[i]!, [c, d] = along[i + 1]!, [p, q] = [c - a, d - b];
      const t = Math.max(0, Math.min(1, ((x - a) * p + (y - b) * q) / (p * p + q * q)));
      least = Math.min(least, Math.hypot(x - a - p * t, y - b - q * t));
    }
    return least;
  }
  static within(line: readonly Point[], x: number, y: number): boolean {
    return line.reduce((inside, [ax, ay], i) => {
      const [bx, by] = line[(i + 1) % line.length]!;
      return ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !inside : inside;
    }, false);
  }
  static in([x, y, w, h]: Rect, a: number, b: number, more = 0): boolean {
    return a > x - more && b > y - more && a < x + w + more && b < y + h + more;
  }
  // How far past the edge of the water a place is: less than nothing in it.
  static bank(x: number, y: number): number {
    const [a, b, w, h] = this.pond;
    return Math.min(this.off(this.brook.along, x, y) - this.brook.half, (Math.hypot((x - a) / w, (y - b) / h) - 1) * h);
  }
  // How much of the rise's height the ground has at a place, from 0 to 1.
  static risen(x: number, y: number): number {
    if (this.within(this.rise, x, y)) { return 1; }
    const t = Math.max(0, 1 - this.off([...this.rise, this.rise[0]!], x, y) / this.flank);
    return t * t * (3 - 2 * t);
  }
}
