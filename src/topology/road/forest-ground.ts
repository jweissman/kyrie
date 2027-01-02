import type { Point } from 'kyr-cartographer';

// A way over the ground: its middle, place by place, with how high it is at each; how wide it is from that; and over
// how many squares beside it the ground goes from its height to that of the land.
interface Way { along: readonly (readonly [x: number, y: number, up: number])[]; half: number; bank: number }

// How high the ground of the forest road is at any place, in squares over the east road of Wending Cross (DR-757): the
// one answer that feet, eyes, things, shades and water have. First there is the land, which goes up from the fields to
// the pines and down over the heath; the ravine is cut through that; and the ways are laid in both.
export class ForestGround {
  // More than so many squares up for one along, and nobody walks there.
  static readonly steep = 0.85;
  static readonly water = -2.55;
  private static readonly land: readonly Point[] = [[0, 0], [50, 0.5], [84, 2], [110, 4.4], [150, 5.2], [190, 4.9],
    [214, 4.3], [240, 5], [270, 7], [300, 9], [330, 9.6], [346, 8.8], [375, 5], [400, 2.2], [420, 1.4]];
  static readonly brook: readonly Point[] = [[236, -10], [234, 8], [228, 22], [229, 36], [223, 50], [224, 64], [218,
    90]];
  private static readonly bed = -3;
  static readonly road: Way = { half: 1.9, bank: 2.4, along: [[-10, 34, 0], [20, 36, 0.2], [44, 42, 0.5], [66, 40, 1],
    [84, 36, 1.5], [104, 34, 2], [124, 37, 2.3], [141, 42, 2.4], [158, 38, 2.4], [174, 34.5, 2.8], [192, 32, 3.7],
    [207, 29, 4.3], [217, 27, 4.5], [240, 27, 4.9], [252, 30, 5.2], [264, 40, 6], [276, 50, 6.9], [290, 50, 7.9],
      [300, 41, 8.7],
    [307, 30, 9.3], [318, 25, 9.7], [330, 25, 9.6], [342, 31, 8.8], [356, 41, 7.1], [372, 45, 5.1], [390, 39, 3],
      [406, 35, 1.8],
    [430, 35, 1.4]] };
  // Where the King's Road comes in from the south, by its first row of squares: it meets this one on the heath.
  static readonly kings = 402;
  // Down by the old road, through the water on stones, and up again; and from the sunk road up to the top of its bank,
  // along that among the beeches, and down.
  static readonly ways: readonly Way[] = [
    { half: 1.3, bank: 2.2, along: [[192, 32, 3.7], [199, 40, 2.4], [206, 48, 0.8], [214, 53, -1.2], [219, 54.5, -2.25],
      [229, 54, -2.25], [235, 50, -1], [243, 43, 1.9], [252, 38, 4.2], [264, 40, 6]] },
    { half: 1, bank: 1.6, along: [[127, 37.5, 2.3], [130, 32, 3.8], [136, 26, 5.2]] },
    { half: 1, bank: 1.6, along: [[162, 37, 2.5], [164, 43, 4], [168, 48, 5.2]] },
    { half: 1.9, bank: 2.4, along: [[406, 35, 1.8], [403, 48, 1.7], [404, 62, 1.5], [404, 90, 1.4]] }];
  // The bridge that the road goes over the ravine by: from which row of squares to which it stands free.
  static readonly bridge = { from: 217, to: 240, half: 1.9 } as const;
  static smooth(t: number): number { const n = Math.max(0, Math.min(1, t)); return n * n * (3 - 2 * n); }
  private static line(x: number): number {
    const all = this.land, i = Math.max(0, all.findIndex(([a]) => a > x) - 1), [a,
      b] = x >= 420 ? all.at(-2)! : all[i]!;
    const [c, d] = x >= 420 ? all.at(-1)! : all[i + 1]!;
    return b + (d - b) * Math.max(0, Math.min(1, (x - a) / (c - a)));
  }
  // How far a place is from a line, and how far on along which part of it the nearest of it is.
  private static near(along: readonly (readonly number[])[], x: number,
    y: number): { far: number; i: number; t: number } {
    const best = { far: Infinity, i: 0, t: 0 };
    for (let i = 0; i + 1 < along.length; i++) {
      const [a, b] = along[i] as [number, number], [c, d] = along[i + 1] as [number, number], [p, q] = [c - a, d - b];
      const t = Math.max(0, Math.min(1, ((x - a) * p + (y - b) * q) / (p * p + q * q)));
      const far = Math.hypot(x - a - p * t, y - b - q * t);
      if (far < best.far) { Object.assign(best, { far, i, t }); }
    }
    return best;
  }
  static far(along: readonly Point[], x: number, y: number): number { return this.near(along, x, y).far; }
  // How far past the edge of any way a place is: less than nothing on one.
  static clear(x: number, y: number): number {
    return [this.road, ...this.ways]
      .reduce((least, w) => Math.min(least, this.near(w.along, x, y).far - w.half), Infinity);
  }
  static off(x: number, y: number): number { return this.near(this.brook, x, y).far; }
  static wet(x: number, y: number): boolean { return !this.decked(x, y) && this.height(x, y) < this.water; }
  static decked(x: number, y: number, more = 0): boolean {
    const { from, to, half } = this.bridge;
    return x > from && x < to && this.near(this.road.along, x, y).far < half + more;
  }
  // The land with the ravine in it, before any way is laid: it is never flat, and least so in the woods.
  private static wild(x: number, y: number): number {
    const roll = 0.42 * Math.sin(x * 0.11 + y * 0.07) + 0.34 * Math.sin(y * 0.19 - x * 0.05 + 1.3)
      + 0.16 * Math.sin(x * 0.43 + 2) * Math.sin(y * 0.37);
    const top = this.line(x) + roll * (0.35 + 0.65 * this.smooth((x - 70) / 28))
      + 0.9 * this.smooth((Math.abs(y - 38) - 24) / 14);
    const far = this.off(x, y), down = 1 - this.smooth((far - 2.2) / 7.5);
    return top + (this.bed - top) * down;
  }
  // As it is walked on, which at the bridge is that, a little past its sides, where its walls stand.
  static height(x: number, y: number): number {
    if (!this.decked(x, y, 0.75)) { return this.bare(x, y); }
    const { i, t } = this.near(this.road.along, x, y), [a, b] = [this.road.along[i]![2], this.road.along[i + 1]![2]];
    return a + (b - a) * t;
  }
  // The ground itself, which goes down under the bridge.
  static bare(x: number, y: number): number {
    const { bridge, road } = this, over = x > bridge.from && x < bridge.to;
    let up = this.wild(x, y);
    for (const way of [...this.ways, road]) {
      const { far, i, t } = this.near(way.along, x, y), { half, bank } = way;
      if (far > half + bank ) { continue; }
      const own = way.along[i]![2] + (way.along[i + 1]![2] - way.along[i]![2]) * t;
      const laid = own + (up - own) * this.smooth((far - half) / bank);
      // At the bridge it is cut where it is higher, and nowhere filled.
      up = way === road && over ? Math.min(up, laid - 0.3) : laid;
    }
    return up;
  }
  // How many squares it goes up for one along, where it is steepest.
  static slope(x: number, y: number): number {
    return Math.hypot(this.height(x + 0.5, y) - this.height(x - 0.5, y), this.height(x, y + 0.5) - this.height(x,
      y - 0.5));
  }
}
