import type { Point } from '../plan-types';
import type { StructureSpan } from '../structure-types';
import { Brush, type Colour } from './brush';
import type { Field } from './field';
import { Shade } from './shade';
import type { Sheet } from './sheet';
import { Surface, type Vertex } from './surface';
import { ThingBrush } from './thing-brush';

// A place on an arch: how far along it is, how far to the one side, and how high.
type At = readonly [along: number, aside: number, high: number];

// Stone carried over a floor, from one pier to another: an arch of cut stones, the courses on that, and a flat top,
// with a low wall along either edge of one that is walked on. It is over whoever goes under it, so that it is painted
// apart (Overhead); and its shadow is the floor's.
export class Arches {
  private static readonly slate: Colour = [84, 92, 112];
  private readonly surface: Surface;
  private readonly long: number;
  private readonly way: Point;
  private readonly foot: number;
  private readonly top: number;
  // Half of what it rests on, along it.
  private readonly end: number;
  private constructor(on: Brush, private readonly of: StructureSpan, private readonly stone: Colour) {
    const { from: [x, y], to: [u, v], wide, foot, rise, over, parapet = 0, ends = wide, roof } = of;
    this.long = Math.hypot(u - x, v - y); this.way = [(u - x) / this.long, (v - y) / this.long];
    this.foot = foot; this.top = foot + rise + over; this.end = ends / 2;
    const [l, t, half] = [Math.min(x, u), Math.min(y, v), wide / 2 + 0.3];
    this.surface = new Surface(on, [l - half, t - half, Math.abs(u - x) + 2 * half, Math.abs(v - y) + 2 * half],
      this.top + Math.max(parapet, roof ? roof.high + roof.rise : 0) + 0.2);
  }
  // One of them by itself, as so many faces on a brush of its own; and of all the others what would hide it, which is
  // what they rest on.
  static seen(spans: readonly StructureSpan[], one: StructureSpan, on: Brush, stone: Colour): void {
    for (const span of spans) {
      const arch = new Arches(on, span, stone);
      arch.piers();
      if (span === one) { arch.stones(); }
      arch.surface.finish();
    }
  }
  // How much of each point of a floor lies in the shadow of any: eight to a square.
  static shadow({ plan: { shapes }, from: { left, top, across, down } }: Sheet): Field | undefined {
    const unit = Shade.samples, near = (shapes?.spans ?? []).filter(({ from: [x, y], to: [u, v], ...of }) => {
      // No farther than it falls, to the right and down.
      const far = of.wide + of.foot + of.rise + of.over + (of.parapet ?? 0);
      return Math.max(x, u) + far > left && Math.min(x, u) - far < left + across && Math.max(y, v) + far > top
        && Math.min(y, v) - far < top + down;
    });
    if (!shapes?.spans?.length) { return undefined; }
    const on = new Brush(across * unit, down * unit, { unit, left, top });
    for (const span of near) {
      const one = new Arches(on, span, [0, 0, 0]);
      one.surface.tree(); one.stones();
    }
    return on.canopy?.blurred(1, 1);
  }
  private point([a, b, z]: At): Vertex {
    const { from: [x, y] } = this.of, [dx, dy] = this.way;
    return this.surface.point(x + a * dx - b * dy, y + a * dy + b * dx, z);
  }
  private face(c: Colour, ...at: readonly [At, At, At, At]): void {
    const [a, b, d, e] = at.map(p => this.point(p)) as [Vertex, Vertex, Vertex, Vertex];
    this.surface.triangle(c, a, b, d); this.surface.triangle(c, d, e, a);
  }
  // Both sides of it, the top of it and what is under it, between two places along it, each from so low to so high.
  private length(c: Colour, [a, low, high]: At, [b, under, over]: At): void {
    const half = this.of.wide / 2;
    for (const s of [-half, half]) { this.side(c, s, [a, low, high], [b, under, over]); }
    this.face(c, [a, -half, high], [b, -half, over], [b, half, over], [a, half, high]);
    this.face(ThingBrush.of3(c, 0.7), [a, -half, low], [b, -half, under], [b, half, under], [a, half, low]);
  }
  // One side of it: where there is much of that, it is seen to be laid in courses.
  private side(c: Colour, s: number, [a, low, high]: At, [b, under, over]: At): void {
    const tall = high - Math.max(low, under), rows = tall > 1 ? Math.round(tall / 0.38) : 1, gap = rows > 1 ? 0.02 : 0;
    // The joints are dark, and nothing is seen through them.
    if (gap) {
      const back = s * 0.99;
      this.face(ThingBrush.of3(c, 0.66), [a, back, low], [b, back, under], [b, back, over], [a, back, high]);
    }
    for (let i = 0; i < rows; i++) {
      const [z, up] = [i / rows, (i + 1) / rows - gap * 1.5], own = gap ? this.tone(a * 5 + i, i, 0.3) : c;
      this.face(own, [a + gap, s, low + (high - low) * z], [b, s, under + (over - under) * z],
        [b, s, under + (over - under) * up], [a + gap, s, low + (high - low) * up]);
    }
  }
  private tone(i: number, j = 0, much = 0.16): Colour {
    const { from: [x, y] } = this.of, own = Math.sin(i * 12.9 + j * 78.2 + x * 3.1 + y * 5.7) * 43758.5;
    return ThingBrush.of3(this.stone, 1 + much * (own - Math.floor(own) - 0.5));
  }
  // What it rests on hides what is behind that, and is the floor's to draw.
  private piers(): void {
    const { surface, of: { wide }, long, foot, end } = this, half = wide / 2;
    surface.glows = true;
    for (const at of [0, long]) {
      for (const t of [-1, 1]) {
        const [s, x] = [t * half, at + t * end] as const;
        this.face([0, 0, 0], [at - end, s, 0], [at + end, s, 0], [at + end, s, foot], [at - end, s, foot]);
        this.face([0, 0, 0], [x, -half, 0], [x, half, 0], [x, half, foot], [x, -half, foot]);
      }
    }
    surface.glows = false;
  }
  private stones(): void {
    const { of: { wide, rise }, long, foot, top, end } = this, half = wide / 2, open = long / 2 - end;
    const ends = Math.max(1, Math.round(end / 0.8)), each = 2 * end / ends;
    for (const at of [0, long]) {
      for (let i = 0; i < ends; i++) {
        const from = at - end + i * each;
        this.length(this.tone(at + i), [from, foot, top], [from + each, foot, top]);
      }
    }
    for (const at of [-end, long + end]) {
      this.face(this.stone, [at, -half, foot], [at, half, foot], [at, half, top], [at, -half, top]);
    }
    // Of a round so great that it goes through its foot on either hand and its crown.
    const great = (open * open + rise * rise) / (2 * rise), turn = Math.asin(Math.min(1, open / great));
    const n = Math.max(7, Math.round(great * 2 * turn / 0.55) | 1), deep = Math.min(0.42, top - foot - rise + 0.2);
    for (let i = 0; i < n; i++) {
      const at = [0, 1, 0.05, 0.95].map(by => -turn + 2 * turn * (i + by) / n) as [number, number, number, number];
      this.cut(at, [great, deep], i * 2 + 1 === n ? 1.5 : 0);
    }
    if (this.of.lit) { this.window(foot + rise + deep + 0.12); }
    this.topped();
    if (this.of.roof) { this.roofed(this.of.roof); }
    if (!this.of.parapet) { for (const at of [this.of.from, this.of.to]) { this.capped(at); } }
  }
  // One stone of the ring, its edges at such turns of it, and what is over that. key: how much paler it is than the
  // rest, of the one at the crown.
  private cut(at: readonly [number, number, number, number], [great, deep]: Point, key: number): void {
    const { of: { wide, foot, rise }, long, top } = this, half = wide / 2 + 0.04;
    const [[a, b], [c, d], [e, f], [g, h], [k, l], [m, n]] = ([[at[0], 0], [at[1], 0], [at[2], 0], [at[3], 0],
      [at[3], deep], [at[2], deep]] as const).map(([t, out]): Point => [long / 2 + (great + out) * Math.sin(t),
      Math.min(top, foot + rise - great + (great + out) * Math.cos(t))]) as [Point, Point, Point, Point, Point, Point];
    const own = key ? ThingBrush.of3(this.stone, key) : ThingBrush.of3(this.tone(at[0] * 9, 0, 0.2), 1.3);
    for (const s of [-half, half]) { this.face(own, [e, s, f], [g, s, h], [k, s, l], [m, s, n]); }
    this.length(ThingBrush.of3(this.tone(at[0] * 9, 1), 0.86), [a, b, top], [c, d, top]);
  }
  // Three lights side by side over the crown, somebody being awake behind them: on the side that is seen.
  private window(low: number): void {
    const { of: { wide }, long, top, surface } = this, high = Math.max(0.5, top - low - 0.2);
    const side = this.way[0] >= 0 ? wide / 2 : -wide / 2, out = Math.sign(side) * 0.05;
    for (const [i, wider] of [-0.62, 0, 0.62].entries()) {
      const [a, b, c] = [long / 2 + wider - 0.22, long / 2 + wider + 0.22, long / 2 + wider];
      const up = high * (i === 1 ? 1 : 0.82), near = side + out;
      this.face(ThingBrush.of3(this.stone, 1.35), [a - 0.09, near, low - 0.08], [b + 0.09, near, low - 0.08],
        [b + 0.09, near, low + up * 0.72], [a - 0.09, near, low + up * 0.72]);
      surface.glows = true;
      const light: Colour = [255, 190 + 14 * (i % 2), 104], lit = near + out;
      this.face(light, [a, lit, low], [b, lit, low], [b, lit, low + up * 0.66], [a, lit, low + up * 0.66]);
      surface.triangle(light, this.point([a, lit, low + up * 0.66]), this.point([b, lit, low + up * 0.66]),
        this.point([c, lit, low + up]));
      surface.glows = false;
      for (const z of [0.3, 0.6]) {
        this.face([70, 48, 34], [a, lit + out, low + up * z], [b, lit + out, low + up * z],
          [b, lit + out, low + up * z + 0.05], [a, lit + out, low + up * z + 0.05]);
      }
    }
  }
  // A square stone on each pier, whichever way the arches go from it.
  private capped([x, y]: Point): void {
    const { surface, of: { wide }, top, stone } = this, half = wide / 2 + 0.12, c = ThingBrush.of3(stone, 1.12);
    const [a, b] = [top - 0.1, top + 0.16].map(z => [[-half, -half], [half, -half], [half, half], [-half, half]]
      .map(([u, v]) => surface.point(x + u!, y + v!, z))) as [Vertex[], Vertex[]];
    for (let i = 0, j = 3; i < 4; j = i++) {
      surface.triangle(c, a[j]!, b[j]!, a[i]!); surface.triangle(c, b[i]!, b[j]!, a[i]!);
    }
    surface.triangle(c, b[0]!, b[1]!, b[2]!); surface.triangle(c, b[2]!, b[3]!, b[0]!);
  }
  // Flat slabs along the top of it, each a hair apart from the next; or a walk, with a low wall at either edge.
  private topped(): void {
    const { of: { wide, parapet = 0 }, long, top, end } = this, half = wide / 2;
    const n = Math.round((long + 2 * end) / 0.95), step = (long + 2 * end) / n;
    for (let i = 0; i < n; i++) {
      const [a, b] = [-end + i * step + 0.03, -end + (i + 1) * step - 0.03];
      const z = top + 0.02, rows = Math.max(1, Math.round(wide / 1.5)), deep = wide / rows;
      for (let j = 0; j < rows; j++) {
        const [near, off] = [-half + j * deep, j % 2 * step / 2];
        const own = ThingBrush.of3(this.tone(i, 2 + j), parapet ? 0.8 : 1);
        const [c, d] = [Math.min(a + off, long + end - 0.1), Math.min(b + off, long + end)];
        this.face(own, [c, near, z], [d, near, z], [d, near + deep - 0.05, z], [c, near + deep - 0.05, z]);
      }
      if (!parapet) { continue; }
      // Every other length of it stands higher.
      const high = top + parapet * (i % 2 ? 1 : 0.62);
      for (const s of [-1, 1]) {
        const [near, far] = [s * (half - 0.5), s * (half + 0.05)], c = this.tone(i, 3 + s);
        for (const at of [near, far]) {
          this.face(c, [a, at, top - 0.2], [b, at, top - 0.2], [b, at, high], [a, at, high]);
        }
        this.face(ThingBrush.of3(c, 1.1), [a, near, high], [b, near, high], [b, far, high], [a, far, high]);
        for (const at of [a, b]) { this.face(c, [at, near, top], [at, far, top], [at, far, high], [at, near, high]); }
      }
    }
  }
  // A room on the top of it: its four walls, and two slopes of slates up to a ridge from left to right, each row
  // of them laid over the joints of that under it.
  private roofed({ from: [l, t], to: [r, f], high, rise }: NonNullable<StructureSpan['roof']>): void {
    const { surface, top } = this, eaves = top + high, middle = (t + f) / 2, stone = ThingBrush.of3(this.stone, 1.05);
    const walls: readonly (readonly [Point, Point])[] = [[[l, t], [r, t]], [[l, f], [r, f]],
      [[l, t], [l, f]], [[r, t], [r, f]]];
    for (const [[a, b], [c, d]] of walls) {
      const at = ([[a, b, top], [c, d, top], [c, d, eaves], [a, b, eaves]] as const).map(p => surface.point(...p));
      surface.triangle(stone, at[0]!, at[1]!, at[2]!); surface.triangle(stone, at[2]!, at[3]!, at[0]!);
    }
    for (const x of [l, r]) {
      // A little under the slates, so that no line of it shows between two rows.
      surface.triangle(stone, surface.point(x, t, eaves - 0.15), surface.point(x, f, eaves - 0.15),
        surface.point(x, middle, eaves + rise - 0.15));
    }
    const rows = Math.round(Math.hypot(middle - t, rise) / 0.34), n = Math.round((r - l + 0.6) / 0.46);
    for (const edge of [t - 0.25, f + 0.25]) {
      for (let j = 0; j < rows; j++) {
        // Each row lies a little over the one below it, so that its foot is seen, and goes on up under the next.
        const [a, b] = [j, Math.min(rows, j + 1.4)].map((k): Point =>
          [edge + (middle - edge) * k / rows, eaves + rise * k / rows]) as [Point, Point];
        for (let i = -1; i < n; i++) {
          const at = [i, i + 1].map(k =>
            Math.min(r + 0.3, Math.max(l - 0.3, l - 0.3 + (k + j % 2 / 2) * (r - l + 0.6) / n)));
          // At either end every other row of them begins with a half.
          if (at[1]! - at[0]! < 0.05) { continue; }
          const own = ThingBrush.of3(Arches.slate,
            1 + 2 * (this.tone(i * 3 + j, j + edge)[0] / this.stone[0] - 1));
          const [p, q, u, v] = ([[at[0]! + 0.02, a[0], a[1] + 0.05], [at[1]!, a[0], a[1] + 0.05], [at[1]!, b[0], b[1]],
            [at[0]! + 0.02, b[0], b[1]]] as const).map(c => surface.point(...c)) as [Vertex, Vertex, Vertex, Vertex];
          surface.triangle(own, p, q, u); surface.triangle(own, u, v, p);
        }
      }
    }
  }
}
