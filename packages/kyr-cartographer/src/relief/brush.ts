import type { Field } from './field';
import type { Box, Point } from '../plan-types';
import { Cover, type Laid, type Spans } from './cover';

// Height at the foot, rise towards the back, thickness where the underside is open, and the share of the
// relief of individual parts. All distances are in squares.
export type ProfileDepth = readonly [base: number, rise: number, depth?: number, relief?: number];
export type Colour = readonly [r: number, g: number, b: number];
// How high a point of a shape is, told by how far it is from the middle, 0, to the edge, 1.
export interface Paint { colour: Colour; high?: number; dark?: number; to?: number; glow?: boolean;
  clear?: boolean;
  // Its edge goes straight down, and is as high as the rest of it.
  sheer?: boolean }

// Paint laid on a picture, shape on shape, each with its edge smooth: a colour, how much of the point it covers, and
// how high it stands over the floor, in points. Shapes are told in squares of the plan.
export class Brush {
  // Red, green and blue, and how much of the point is covered.
  readonly paint: Float32Array;
  readonly high: Float32Array;
  // Visible faces grouped by their row on the ground, in runs of x, screen y and colour.
  surfaces?: Map<number, number[]>;
  // The shadow of an open crown falls clear of the trunk. Eight samples to a square.
  canopy?: Field;
  readonly glow: Uint8Array;
  private readonly cover: Cover;
  // crisp: every point is wholly under a shape or not at all, for what is painted larger than it is shown.
  constructor(readonly wide: number, readonly tall: number, readonly from: Laid,
    private readonly crisp = false) {
    this.paint = new Float32Array(wide * tall * 4);
    this.high = new Float32Array(wide * tall);
    this.glow = new Uint8Array(wide * tall);
    this.cover = new Cover(wide, tall, from);
  }
  // A height alone fills the whole column down to the floor. For an open form, record how much of the
  // column is material. Store that extra field only on floors with such a piece, in points plus one.
  thickness?: Uint8Array;
  profile([x, y, w, h]: Box, [base, rise, depth, relief = 0]: ProfileDepth): void {
    const { unit, left, top } = this.from, { wide, tall, paint, high } = this;
    const a = Math.max(0, Math.round((x - left) * unit)), b = Math.max(0, Math.round((y - top) * unit));
    const r = Math.min(wide, Math.round((x + w - left) * unit)), d = Math.min(tall, Math.round((y + h - top) * unit));
    const thin = depth && (this.thickness ??= new Uint8Array(wide * tall));
    for (let j = b; j < d; j++) {
      const level = (base + rise * (d - j - 0.5) / (h * unit)) * unit;
      for (let i = a, s = j * wide + a; i < r; i++, s++) {
        const p = s * 4 + 3;
        if (paint[p]! < 0.5) { continue; }
        high[s] = level + relief * high[s]!;
        if (thin) { thin[s] = Math.min(255, 1 + Math.round(depth! * unit)); }
        // A narrow rim inside the profile. Keep its material on the side that the room will raise.
        const rim = (i > a && paint[p - 4]! < 0.5) || (i + 1 < r && paint[p + 4]! < 0.5)
          || (j > b && paint[p - wide * 4]! < 0.5) || (j + 1 < d && paint[p + wide * 4]! < 0.5);
        if (rim && unit >= 14) {
          for (let k = p - 3; k < p; k++) { paint[k]! *= 0.78; }
        }
      }
    }
  }
  get unit(): number { return this.from.unit; }
  shape(points: readonly Point[], paint: Paint): void {
    this.cover.shape(points, (y, low, most) => { this.put(y, [low, most], paint); });
  }
  // What is painted there taken off again.
  clear(points: readonly Point[]): void { this.shape(points, { colour: [0, 0, 0], clear: true }); }
  round(cx: number, cy: number, r: number, paint: Paint): void {
    const x = this.cover.x(cx), y = this.cover.y(cy), wide = Math.max(0.6, r * this.from.unit);
    this.lay([y - wide, y + wide], (at, out) => {
      const half = 1 - ((at - y) / wide) ** 2;
      if (half > 0) { out.push(x - wide * Math.sqrt(half), x + wide * Math.sqrt(half)); }
    }, paint, [x, y, wide]);
  }
  // A box of the plan with its corners rounded, less so much on every side.
  box([x, y, w, h]: readonly [number, number, number, number], paint: Paint, round = 0.06): void {
    const [l, t, r, f] = [this.cover.x(x), this.cover.y(y), this.cover.x(x + w), this.cover.y(y + h)],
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
  // The same painted at once and joined at its corners, so that a paint half clear lies evenly all the way along it. A
  // line that ends where it began has no ends.
  band(points: readonly Point[], width: number, paint: Paint): void {
    const half = Math.max(width / 2, 0.45 / this.from.unit), [a, z] = [points[0]!, points.at(-1)!];
    const shut = points.length > 3 && Math.hypot(a[0] - z[0], a[1] - z[1]) < 1e-6;
    const line = shut ? points.slice(1) : points;
    const sides = [half, -half].map(off => line.map((at, i): Point => {
      const was = line[i - 1] ?? (shut ? line.at(-1)! : at), next = line[i + 1] ?? (shut ? line[0]! : at);
      const [x, y] = Brush.joint(was, at, next);
      return [at[0] + x * off, at[1] + y * off];
    }));
    const [one, other] = sides.map(side => shut ? [...side, side[0]!] : side);
    this.shape([...one!, ...other!.reverse()], paint);
  }
  // Which way the edge of a line lies from a corner of it, and how many times half its width off: no more than three.
  private static joint(was: Point, at: Point, next: Point): Point {
    const [a, b] = [Brush.across(was, at), Brush.across(at, next)];
    const [[ax, ay], [bx, by]] = [a ?? b ?? [0, 0], b ?? a ?? [0, 0]];
    const [x, y] = [ax + bx, ay + by], far = 2 / Math.max(x * x + y * y, 2 / 3);
    return [x * far, y * far];
  }
  private static across([ax, ay]: Point, [bx, by]: Point): Point | undefined {
    const long = Math.hypot(bx - ax, by - ay);
    return long ? [(ay - by) / long, (bx - ax) / long] : undefined;
  }
  private lay(rows: readonly [number, number], spans: Spans, paint: Paint,
    round?: readonly [number, number, number]): void {
    this.cover.lay(rows, spans, (y, low, most) => { this.put(y, [low, most], paint, round); });
  }
  private put(y: number, [low, most]: readonly [number, number],
    { colour: [r, g, b], high, dark = 1, to = high, glow, clear, sheer }: Paint,
    round?: readonly [number, number, number]): void {
    const { cover: { at: cover }, paint, from: { unit } } = this, domed = round && to !== high ? round : undefined;
    // How high the row is, and how much of that it loses for each point it is off the middle.
    const [flat, off, falls] = [high! * unit, domed ? (y + 0.5 - domed[1]) ** 2 : 0, domed
      ? (high! - to!) * unit / domed[2] : 0];
    for (let x = low, s = y * this.wide + low; x <= most; x++, s++) {
      const c = (this.crisp ? cover[x]! >= 0.5 ? 1 : 0 : cover[x]!) * dark;
      cover[x] = 0;
      if (c <= 0.004) { continue; }
      if (clear) { paint[s * 4 + 3]! *= 1 - c; continue; }
      const p = s * 4;
      if (c >= 0.999) {
        paint[p] = r; paint[p + 1] = g; paint[p + 2] = b; paint[p + 3] = 1; this.glow[s] = glow ? 1 : 0;
        if (high !== undefined) {
          this.high[s] = domed ? Math.max(to! * unit, flat - falls * Math.sqrt((x + 0.5 - domed[0]) ** 2 + off)) : flat;
        }
        continue;
      }
      const had = paint[p + 3]! * (1 - c), all = had + c;
      paint[p] = (paint[p]! * had + r * c) / all; paint[p + 1] = (paint[p + 1]! * had + g * c) / all;
      paint[p + 2] = (paint[p + 2]! * had + b * c) / all; paint[p + 3] = all;
      if (c > 0.5 || !had) { this.glow[s] = glow ? 1 : 0; }
      if (high === undefined) { continue; }
      const z = domed ? Math.max(to! * unit, flat - falls * Math.sqrt((x + 0.5 - domed[0]) ** 2 + off)) : flat;
      this.high[s] = sheer ? c > 0.5 ? z : this.high[s]! : this.high[s]! * (1 - c) + z * c;
    }
  }
}
