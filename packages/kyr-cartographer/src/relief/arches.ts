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
      this.top + Math.max(parapet, roof ? roof.high + (parapet || 0.6) : 0) + 0.2);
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
    const low = foot + rise + deep + 0.12, { lit, roof, grate } = this.of;
    if (lit && !roof) { this.window([low, Math.max(0.5, top - low - 0.2)], wide / 2); }
    if (grate !== undefined) { this.drawn(grate); }
    this.topped();
    if (roof) { this.roomed(roof); }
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
  // Three lights side by side over the crown, from so low and so high, somebody being awake behind them: on the side
  // that is seen, so far from its middle line.
  private window([low, high]: Point, far: number): void {
    const { long, surface } = this, side = this.way[0] >= 0 ? far : -far, out = Math.sign(side) * 0.05;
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
  // The top of it: flat slabs, or a walk with a low wall at either edge.
  private topped(): void {
    const { of: { wide, parapet = 0, roof }, long, top, end } = this, half = wide / 2;
    this.paved([-end, long + end], [-half, half], [top, parapet], roof ? [-1] : [-1, 1]);
  }
  // Flat slabs from one place along it to another and from side to side, each a hair apart from the next; and along
  // the edges a low wall, if that has any height: that on the one side of it, -1, and on the other, 1.
  private paved([from, to]: Point, [left, right]: Point, [top, parapet]: Point, edges: readonly (-1 | 1)[]): void {
    const n = Math.round((to - from) / 0.95), step = (to - from) / n, wide = right - left;
    for (let i = 0; i < n; i++) {
      const [a, b] = [from + i * step + 0.03, from + (i + 1) * step - 0.03];
      const z = top + 0.02, rows = Math.max(1, Math.round(wide / 1.5)), deep = wide / rows;
      for (let j = 0; j < rows; j++) {
        const [near, off] = [left + j * deep, j % 2 * step / 2];
        const own = ThingBrush.of3(this.tone(i, 2 + j), parapet ? 0.8 : 1);
        const [c, d] = [Math.min(a + off, to - 0.1), Math.min(b + off, to)];
        this.face(own, [c, near, z], [d, near, z], [d, near + deep - 0.05, z], [c, near + deep - 0.05, z]);
      }
      if (!parapet) { continue; }
      // Every other length of it stands higher.
      const high = top + parapet * (i % 2 ? 1 : 0.62);
      for (const s of edges) {
        const at = s < 0 ? left : right;
        this.block(this.tone(i, 3 + s), [a, b], [at - s * 0.5, at + s * 0.05], [top, high]);
      }
    }
  }
  // A block of a low wall: its two sides, its top, and its ends.
  private block(c: Colour, [a, b]: Point, [near, far]: Point, [top, high]: Point): void {
    for (const at of [near, far]) {
      this.face(c, [a, at, top - 0.2], [b, at, top - 0.2], [b, at, high], [a, at, high]);
    }
    this.face(ThingBrush.of3(c, 1.1), [a, near, high], [b, near, high], [b, far, high], [a, far, high]);
    for (const at of [a, b]) { this.face(c, [at, near, top], [at, far, top], [at, far, high], [at, near, high]); }
  }
  // A room on the top of it: its four walls in their courses, and over them a flat roof with a low wall about it.
  private roomed({ from, to, high }: NonNullable<StructureSpan['roof']>): void {
    const { top, stone, of: { from: [x, y], parapet = 0.6, lit } } = this, roof = top + high;
    const [l, t, r, f] = [from[0] - x, from[1] - y, to[0] - x, to[1] - y], n = Math.round(r - l);
    for (let i = 0; i < n; i++) {
      const [a, b] = [l + (r - l) * i / n, l + (r - l) * (i + 1) / n];
      for (const s of [t, f]) { this.side(stone, s, [a, top, roof], [b, top, roof]); }
    }
    for (const a of [l, r]) { this.face(this.tone(a), [a, t, top], [a, f, top], [a, f, roof], [a, t, roof]); }
    // Nothing is seen through its joints.
    this.face(ThingBrush.of3(stone, 0.75), [l, t, roof], [r, t, roof], [r, f, roof], [l, f, roof]);
    this.paved([l, r], [t, f], [roof, parapet], [-1, 1]);
    const m = Math.round((f - t) / 0.95);
    for (let i = 1; i < m - 1; i++) {
      const [a, b] = [i, i + 1].map(k => t + (f - t) * k / m) as [number, number];
      const up = roof + parapet * (i % 2 ? 1 : 0.62);
      this.block(this.tone(i, 5), [l - 0.05, l + 0.5], [a + 0.03, b - 0.03], [roof, up]);
      this.block(this.tone(i, 6), [r - 0.5, r + 0.05], [a + 0.03, b - 0.03], [roof, up]);
    }
    if (lit) { this.window([top + 0.28, high - 0.45], f); }
  }
  // A gate of iron bars drawn up into it, just within the side that is seen: its teeth hang so low over the road.
  private drawn(low: number): void {
    const { of: { wide, foot, rise }, long, end } = this, aside = wide / 2 - 0.45, [from, to] = [end, long - end];
    const open = (to - from) / 2, great = (open * open + rise * rise) / (2 * rise), n = Math.round((to - from) / 0.42);
    const iron: Colour = [206, 212, 226], dark = ThingBrush.of3(iron, 0.6);
    for (let i = 1; i < n; i++) {
      const at = from + (to - from) * i / n, off = at - long / 2, half = 0.07;
      const up = foot + rise - great + Math.sqrt(great * great - off * off) + 0.1;
      if (up < low + 0.1) { continue; }
      this.face(i % 2 ? iron : ThingBrush.of3(iron, 0.9), [at - half, aside, low], [at + half, aside, low],
        [at + half, aside, up], [at - half, aside, up]);
      this.surface.triangle(iron, this.point([at - half * 1.6, aside, low]), this.point([at + half * 1.6, aside, low]),
        this.point([at, aside, low - 0.2]));
      for (const z of [0.12, 0.5].map(k => low + k).filter(k => k < up)) {
        const each = (to - from) / n;
        this.face(dark, [at - each / 2, aside - 0.03, z], [at + each / 2, aside - 0.03, z],
          [at + each / 2, aside - 0.03, z + 0.07], [at - each / 2, aside - 0.03, z + 0.07]);
      }
    }
  }
}
