import { TraceTurn } from './trace-turn';
import type { Point } from '../plan-types';
import { traces, type Trace } from '../traces';
import type { Brush, Colour } from './brush';

const shadow: Colour = [32, 22, 26], chalk: Colour = [245, 230, 195], straw: Colour = [216, 165, 87];
const rose: Colour = [208, 69, 72], green: Colour = [106, 138, 63], blue: Colour = [80, 132, 144];

// The ordered corners travel with the room. Draw in hundredths of a square, on the floor under the furniture.
export class FloorTraces {
  private constructor(private on: Brush, private origin: Point, private u: Point, private v: Point) {}
  static draw(on: Brush, kind: Trace, at: readonly Point[]): void {
    const [a, b, , d] = at, [w, h] = traces[kind];
    if (!a || !b || !d) { return; }
    new FloorTraces(on, a, [(b[0] - a[0]) / w, (b[1] - a[1]) / w],
      [(d[0] - a[0]) / h, (d[1] - a[1]) / h])[kind]();
  }
  private p([x, y]: Point): Point {
    return [this.origin[0] + (this.u[0] * x + this.v[0] * y) / 100,
      this.origin[1] + (this.u[1] * x + this.v[1] * y) / 100];
  }
  private dot(c: Colour, opacity: number, ...[x, y, r]: [number, number, number]): void {
    this.on.round(...this.p([x, y]), r / 100, { colour: c, dark: opacity });
  }
  private line(c: Colour, opacity: number, wide: number, ...points: Point[]): void {
    this.on.line(points.map(p => this.p(p)), wide / 100, { colour: c, dark: opacity });
  }
  private fill(c: Colour, opacity: number, ...points: Point[]): void {
    this.on.shape(points.map(p => this.p(p)), { colour: c, dark: opacity });
  }
  private arc([x, y]: Point, r: number, start: number, end: number): Point[] {
    return Array.from({ length: 25 }, (_, i) => {
      const a = start + (end - start) * i / 24;
      return [x + Math.cos(a) * r, y + Math.sin(a) * r];
    });
  }
  // Cut the sharp corners off slack thread and the snail's change of course.
  private curve(steps: Point[]): Point[] {
    const path: Point[] = [steps[0]!];
    for (let i = 1; i < steps.length - 1; i++) {
      const [a, b] = steps[i - 1]!, [x, y] = steps[i]!, [u, v] = steps[i + 1]!;
      for (let j = 0; j <= 5; j++) {
        const start = (1 - j / 5) ** 2 / 2, end = (j / 5) ** 2 / 2;
        path.push([x + (a - x) * start + (u - x) * end, y + (b - y) * start + (v - y) * end]);
      }
    }
    return [...path, steps.at(-1)!];
  }
  private inkpaws(): void {
    const ink: Colour = [24, 18, 37];
    for (const [x, y, r] of [[24, 36, 18], [41, 39, 9], [10, 56, 5], [43, 16, 4], [58, 56, 3]] as const) {
      this.dot(ink, 0.88, x, y, r);
    }
    // The forepaws leave less ink with every step. At the end the cat turns up the aisle.
    const steps = [[68, 84, 0.8], [126, 100, 0.5], [160, 144, 0.22], [223, 135, 0],
      [271, 146, -0.42], [306, 97, -0.65], [356, 70, -0.92]] as const;
    for (const [i, [x, y, angle]] of steps.entries()) {
      const opacity = 0.93 - i * 0.096;
      this.dot(ink, opacity, x, y, 9);
      for (const a of [-0.97, -0.33, 0.33, 0.97]) {
        this.dot(ink, opacity, x + 16 * Math.cos(angle + a), y + 16 * Math.sin(angle + a), 4.3);
      }
    }
  }
  private unravelling(): void {
    const thread: Colour = [225, 100, 61];
    const loose = this.curve([[12, 2], [42, 50], [56, 93], [76, 112], [105, 114], [142, 86],
      [150, 65], [144, 44], [119, 44], [110, 67], [139, 119], [171, 148], [207, 151], [251, 126]]);
    this.line(shadow, 0.51, 5, ...loose.map(([x, y]): Point => [x, y + 2]));
    this.line(thread, 0.96, 3.5, ...loose);
    this.dot(shadow, 0.52, 253, 135, 29);
    this.dot(rose, 1, 248, 128, 27);
    for (let n = 0; n < 3; n++) {
      this.line(thread, 1, 4, [226, 120 + 8 * n], [243, 112 + 8 * n], [266, 111 + 8 * n]);
    }
    this.line([132, 34, 34], 0.9, 5, [244, 103], [257, 119], [261, 149]);
    this.line(thread, 0.96, 5, [236, 105], [246, 120], [252, 153]);
  }
  private leaf([x, y]: Point, [u, v]: Point, colour: Colour, w: number): void {
    const a = x + u / 2, b = y + v / 2, n = w / Math.hypot(u, v), l = v * n, h = u * n;
    this.fill(shadow, 0.52, [x, y + 3], [a + l, b - h + 3], [x + u, y + v + 3], [a - l, b + h + 3]);
    this.fill(colour, 0.98, [x, y], [a + l, b - h], [x + u, y + v], [a - l, b + h]);
    this.fill(chalk, 0.29, [x, y], [a + l, b - h], [x + u, y + v]);
  }
  private clippings(): void {
    this.line(green, 1, 3, [23, 41], [80, 56], [124, 90]);
    this.leaf([43, 46], [36, -23], green, 10);
    this.leaf([70, 54], [8, 35], green, 10);
    this.leaf([122, 123], [25, 31], green, 8);
    this.leaf([91, 108], [-39, 19], [150, 153, 57], 8);
    this.leaf([146, 80], [28, -7], green, 9);
    for (const [x, y] of [[124, 90], [53, 96], [173, 156]] as const) {
      this.dot(straw, 1, x, y, 7);
      this.dot(chalk, 0.7, x - 1, y - 2, 4);
    }
  }
  private moonstudy(): void {
    // One chalked arc is left unfinished, the last moon only roughed in.
    for (const [from, to] of [[-2.47, -2.21], [-1.91, -1.72], [-1.43, -1.19], [-0.94, -0.66]] as const) {
      this.line(chalk, 0.45, 3, ...this.arc([150, 222], 168, from, to));
    }
    for (const [i, [x, y]] of ([[22, 138], [73, 74], [150, 49], [227, 74], [278, 138]] as const).entries()) {
      this.line(chalk, 0.56, 2.7, ...this.arc([x, y], 18, 0.2, 6.1));
      for (let j = -14; j <= 14; j += 4) {
        const r = Math.sqrt(16 ** 2 - j ** 2), sign = i > 2 ? -1 : 1;
        this.line(chalk, 0.7, 3, [x + sign * r, y + j], [x - sign * r * (1 - 0.81 * Math.abs(i - 2)), y + j]);
      }
    }
    this.line(chalk, 0.52, 2.6, [85, 154], [138, 114], [174, 132], [222, 112]);
    for (const [x, y] of [[85, 154], [138, 114], [174, 132], [222, 112], [156, 169]] as const) {
      this.line(chalk, 0.8, 3, [x - 7, y], [x + 7, y]);
      this.line(chalk, 0.8, 3, [x, y - 8], [x, y + 8]);
    }
  }
  private petals(): void {
    const pink: Colour = [248, 160, 150], pale: Colour = [255, 206, 168];
    const drift = [[16, 45], [29, 63], [43, 26], [50, 67], [71, 46], [89, 65], [41, 96], [65, 88],
      [99, 106], [125, 84], [98, 148], [139, 132], [156, 110], [178, 146], [221, 157], [234, 134],
      [262, 169], [218, 93], [279, 77], [73, 138]] as const;
    for (const [i, [x, y]] of drift.entries()) {
      const a = i * 2.38, c = i % 5 === 2 ? pale : i % 3 ? rose : pink;
      const p = new TraceTurn(x, y, a), [sx, sy] = p.at(6, 0);
      this.dot(shadow, 0.4, sx, sy + 3, 6);
      this.fill(c, 1, p.at(0, 0), p.at(6, -7), p.at(12, -7), p.at(15, -3), p.at(14, 4), p.at(9, 7), p.at(3, 5));
      this.fill(chalk, 0.38, p.at(0, 0), p.at(10, 3), p.at(14, 0), p.at(12, 5), p.at(7, 7));
    }
    this.leaf([61, 51], [-36, -13], green, 8);
    this.leaf([183, 120], [22, -10], green, 7);
  }
  private pinions(): void {
    for (const [x, y, a] of [[38, 84, -0.75], [151, 157, -2.48], [209, 91, 0.5]] as const) {
      const p = new TraceTurn(x, y, a);
      this.fill(shadow, 0.45, p.at(2, 4), p.at(28, -7), p.at(69, 4), p.at(42, 13), p.at(19, 14));
      this.fill([148, 155, 171], 0.98, p.at(0, 0),
        p.at(17, -10), p.at(38, -11), p.at(68, 1), p.at(35, 10), p.at(13, 8));
      this.fill(chalk, 0.6, p.at(0, 0), p.at(15, -10), p.at(33, -11), p.at(45, -4), p.at(36, -2));
      this.line(shadow, 0.6, 5, p.at(46, -5), p.at(53, 4));
      this.line(chalk, 0.85, 2.8, p.at(-17, 3), p.at(14, -1), p.at(42, -2), p.at(62, 1));
    }
    for (const [x, y] of [[113, 47], [123, 64], [145, 57], [175, 120], [152, 71], [202, 45],
      [61, 142], [127, 78], [243, 157], [174, 43], [119, 31], [204, 69]] as const) {
      this.leaf([x, y], [7, 5], straw, 3);
    }
  }
  private silvertrail(): void {
    const track = this.curve([[14, 172], [52, 152], [78, 101], [61, 66], [40, 63], [23, 86],
      [32, 115], [65, 124], [108, 105], [135, 61], [165, 49]]);
    this.line([156, 205, 200], 0.38, 7, ...track);
    this.line(chalk, 0.5, 2.4, ...track.slice(4, 27));
    this.line(chalk, 0.55, 2.4, ...track.slice(32));
    this.line(shadow, 0.9, 15, [147, 59], [177, 46]);
    this.line(shadow, 1, 2, [173, 47], [173, 32]);
    this.line(shadow, 1, 2, [176, 45], [188, 34]);
    this.dot([118, 62, 37], 1, 157, 48, 18);
    this.line(straw, 1, 4, ...this.arc([157, 48], 13, -3.5, 1.2), ...this.arc([157, 52], 7, 0.76, 5.6));
  }
  private hobnails(): void {
    for (const [i, [x, y]] of ([[42, 52], [103, 137], [177, 91], [254, 150], [333, 65]] as const).entries()) {
      const k = 0.62 - i * 0.07, a = 0.41 - 0.19 * i + (i % 2 ? 0.14 : -0.12);
      const p = new TraceTurn(x, y, a);
      this.fill(shadow, k * 0.7, p.at(-26, -11), p.at(-12, -11), p.at(-12, 11), p.at(-26, 11));
      this.fill(shadow, k, p.at(-4, -12), p.at(14, -14), p.at(27, -8), p.at(28, 8), p.at(18, 15), p.at(-4, 13));
      for (const v of [-11, 11]) { for (const u of [-22, 1, 13]) { this.dot(shadow, k, ...p.at(u, v), 3); } }
    }
  }
  private hopscotch(): void {
    const c: Colour = [242, 213, 145];
    for (const [i, y] of [347, 290, 233, 176, 119].entries()) {
      const x = i % 2 ? 39 : 70, shift = i % 3 - 1;
      this.line(chalk, 0.78, 4.5, [x, y + 1], [x - 1, y - 55], [200 - x, y - 57],
        [201 - x, y], [x + shift, y + 1]);
      if (i % 2) { this.line(chalk, 0.75, 4, [99, y], [101, y - 56]); }
    }
    this.line(c, 0.8, 5, ...this.arc([100, 62], 43, Math.PI, 2 * Math.PI));
    this.line(c, 0.82, 4, [55, 62], [144, 62]);
    for (let i = 1; i < 6; i++) {
      const a = Math.PI * i / 6;
      this.line(c, 0.8, 4, [100 + 49 * Math.cos(a), 62 - 49 * Math.sin(a)],
        [100 + 59 * Math.cos(a), 62 - 59 * Math.sin(a)]);
    }
    for (const x of [88, 111]) { this.dot(c, 0.87, x, 38, 3); }
    this.line(c, 0.85, 3, [88, 48], [98, 53], [110, 48]);
    this.line(blue, 0.93, 6, [74, 363], [121, 361]);
    this.dot(shadow, 0.8, 68, 155, 10);
    this.dot([179, 153, 121], 1, 66, 151, 9);
  }
  private shavings(): void {
    for (const [i, [x, y, r]] of ([[26, 86, 11], [80, 58, 21], [111, 113, 13], [145, 70, 16],
      [46, 133, 18], [157, 157, 11], [119, 33, 8]] as const).entries()) {
      const loop = this.arc([x, y], r, i, i + 4.9);
      this.on.band(loop.map(([a, b]) => this.p([a, b + 4])), 0.09, { colour: shadow, dark: 0.65 });
      this.on.band(loop.map(p => this.p(p)), 0.07, { colour: straw });
      this.on.band(loop.slice(4, 14).map(p => this.p(p)), 0.04, { colour: chalk, dark: 0.55 });
    }
    this.leaf([28, 60], [20, -36], straw, 5);
    this.leaf([83, 177], [18, -33], straw, 6);
    this.leaf([180, 92], [-30, 16], straw, 4);
  }
}
