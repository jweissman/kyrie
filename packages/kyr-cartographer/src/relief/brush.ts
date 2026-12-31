import type { Point } from '../plan-types';

export type Colour = readonly [r: number, g: number, b: number];
// How high a point of a shape is, told by how far it is from the middle, 0, to the edge, 1.
export interface Paint { colour: Colour; high?: number; dark?: number; to?: number; glow?: boolean }
type Spans = (y: number, out: number[]) => void;

// Paint laid on a picture, shape on shape, each with its edge smooth: a colour, how much of the point it covers, and
// how high it stands over the floor, in points. Shapes are told in squares of the plan.
export class Brush {
  // Red, green and blue, and how much of the point is covered.
  readonly paint: Float32Array;
  readonly high: Float32Array;
  readonly glow: Uint8Array;
  private readonly cover: Float32Array;
  private readonly found: number[] = [];
  // unit: how many points a square is across. left, top: the square the picture begins at.
  constructor(readonly wide: number, readonly tall: number, private readonly from: { unit: number; left: number;
    top: number }) {
    this.paint = new Float32Array(wide * tall * 4);
    this.high = new Float32Array(wide * tall);
    this.glow = new Uint8Array(wide * tall);
    this.cover = new Float32Array(wide + 2);
  }
  private x(x: number): number { return (x - this.from.left) * this.from.unit; }
  private y(y: number): number { return (y - this.from.top) * this.from.unit; }
  shape(points: readonly Point[], paint: Paint): void {
    const line = points.map(([x, y]) => [this.x(x), this.y(y)] as const);
    this.lay(Brush.bounds(line), Brush.within.bind(Brush, line), paint);
  }
  private static bounds(line: readonly Point[]): [number, number] {
    return [line.reduce((n, p) => Math.min(n, p[1]), Infinity), line.reduce((n, p) => Math.max(n, p[1]), -Infinity)];
  }
  // Where a level line goes into a shape and out of it.
  private static within(line: readonly Point[], y: number, out: number[]): void {
    for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
      const [ax, ay] = line[j]!, [bx, by] = line[i]!;
      if (ay <= y !== by <= y) { out.push((bx - ax) * (y - ay) / (by - ay) + ax); }
    }
    if (out.length > 1) { out.sort((a, b) => a - b); }
  }
  round(cx: number, cy: number, r: number, paint: Paint): void {
    const x = this.x(cx), y = this.y(cy), wide = Math.max(0.6, r * this.from.unit);
    this.lay([y - wide, y + wide], (at, out) => {
      const half = 1 - ((at - y) / wide) ** 2;
      if (half > 0) { out.push(x - wide * Math.sqrt(half), x + wide * Math.sqrt(half)); }
    }, paint, [x, y, wide]);
  }
  // A box of the plan with its corners rounded, less so much on every side.
  box([x, y, w, h]: readonly [number, number, number, number], paint: Paint, round = 0.06): void {
    const [l, t, r, f] = [this.x(x), this.y(y), this.x(x + w), this.y(y + h)],
      q = Math.min(round * this.from.unit, (r - l) / 2, (f - t) / 2);
    this.lay([t, f], (at, out) => {
      if (at <= t || at >= f) { return; }
      const off = Math.max(0, t + q - at, at - f + q), in_ = off > 0 ? q - Math.sqrt(Math.max(0, q * q - off * off))
        : 0;
      out.push(l + in_, r - in_);
    }, paint);
  }
  // A line of some width from point to point, each stretch of it by itself.
  line(points: readonly Point[], width: number, paint: Paint): void {
    const half = Math.max(width / 2, 0.45 / this.from.unit);
    for (const [i, [bx, by]] of points.entries()) {
      if (!i) { continue; }
      const [ax, ay] = points[i - 1]!, long = Math.hypot(bx - ax, by - ay) || 1;
      const [ux, uy] = [(bx - ax) / long * half, (by - ay) / long * half];
      this.shape([[ax - uy, ay + ux], [bx - uy, by + ux], [bx + uy, by - ux], [ax + uy, ay - ux]], paint);
    }
  }
  // Four lines looked along in every row of points, and what of each point they go over.
  private lay([top, foot]: readonly [number, number], spans: Spans, paint: Paint,
    round?: readonly [number, number, number]): void {
    const { cover, found, wide, tall } = this;
    for (let y = Math.max(0, Math.floor(top)); y < Math.min(tall, Math.ceil(foot)); y++) {
      let [low, most] = [wide, -1];
      for (let sub = 0; sub < 4; sub++) {
        found.length = 0;
        spans(y + sub / 4 + 0.125, found);
        for (let i = 0; i + 1 < found.length; i += 2) {
          const a = Math.max(0, found[i]!), b = Math.min(wide, found[i + 1]!);
          if (b <= a) { continue; }
          const first = Math.floor(a), last = Math.min(wide - 1, Math.floor(b));
          low = Math.min(low, first); most = Math.max(most, last);
          if (first === last) { cover[first]! += (b - a) / 4; continue; }
          cover[first]! += (first + 1 - a) / 4; cover[last]! += (b - last) / 4;
          for (let x = first + 1; x < last; x++) { cover[x]! += 0.25; }
        }
      }
      if (most >= low) { this.put(y, [low, most], paint, round); }
    }
  }
  private put(y: number, [low, most]: readonly [number, number],
    { colour: [r, g, b], high, dark = 1, to = high, glow }: Paint,
    round?: readonly [number, number, number]): void {
    const { cover, paint } = this;
    for (let x = low, s = y * this.wide + low; x <= most; x++, s++) {
      const c = cover[x]! * dark;
      cover[x] = 0;
      if (c <= 0.004) { continue; }
      const p = s * 4, had = paint[p + 3]! * (1 - c), all = had + c;
      paint[p] = (paint[p]! * had + r * c) / all; paint[p + 1] = (paint[p + 1]! * had + g * c) / all;
      paint[p + 2] = (paint[p + 2]! * had + b * c) / all; paint[p + 3] = all;
      if (c > 0.5 || !had) { this.glow[s] = glow ? 1 : 0; }
      if (high === undefined) { continue; }
      const z = round && to !== high ? to! + (high - to!) * Math.max(0,
        1 - Math.hypot(x + 0.5 - round[0], y + 0.5 - round[1]) / round[2]) : high;
      this.high[s] = this.high[s]! * (1 - c) + z * this.from.unit * c;
    }
  }
}
