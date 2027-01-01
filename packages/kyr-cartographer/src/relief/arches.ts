import type { Point } from '../plan-types';
import type { StructureSpan } from '../structure-types';
import { Brush, type Colour } from './brush';
import type { Field } from './field';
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
  private constructor(on: Brush, private readonly of: StructureSpan, private readonly stone: Colour) {
    const { from: [x, y], to: [u, v], wide, foot, rise, over, parapet = 0 } = of;
    this.long = Math.hypot(u - x, v - y); this.way = [(u - x) / this.long, (v - y) / this.long];
    this.foot = foot; this.top = foot + rise + over;
    const [l, t, half] = [Math.min(x, u), Math.min(y, v), wide / 2 + 0.3];
    this.surface = new Surface(on, [l - half, t - half, Math.abs(u - x) + 2 * half, Math.abs(v - y) + 2 * half],
      this.top + parapet + 0.2);
  }
  // Every one of them, as so many faces on a brush of their own.
  static seen(spans: readonly StructureSpan[], on: Brush, stone: Colour): void {
    for (const span of spans) { new Arches(on, span, stone).built(); }
  }
  // How much of each point of a floor lies in the shadow of any: eight to a square.
  static shadow({ plan: { shapes }, wide, tall, unit, from: { left, top } }: Sheet): Field | undefined {
    if (!shapes?.spans?.length) { return undefined; }
    const on = new Brush(wide, tall, { unit, left, top });
    for (const span of shapes.spans) {
      const one = new Arches(on, span, [0, 0, 0]);
      one.surface.tree(); one.stones();
    }
    return on.canopy?.blurred(1, 1);
  }
  private built(): void { this.piers(); this.stones(); this.surface.finish(); }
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
    for (const s of [-half, half]) { this.face(c, [a, s, low], [b, s, under], [b, s, over], [a, s, high]); }
    this.face(c, [a, -half, high], [b, -half, over], [b, half, over], [a, half, high]);
    this.face(ThingBrush.of3(c, 0.7), [a, -half, low], [b, -half, under], [b, half, under], [a, half, low]);
  }
  private tone(i: number, j = 0, much = 0.16): Colour {
    const { from: [x, y] } = this.of, own = Math.sin(i * 12.9 + j * 78.2 + x * 3.1 + y * 5.7) * 43758.5;
    return ThingBrush.of3(this.stone, 1 + much * (own - Math.floor(own) - 0.5));
  }
  // What it rests on hides what is behind that, and is the floor's to draw.
  private piers(): void {
    const { surface, of: { wide }, long, foot } = this, half = wide / 2;
    surface.glows = true;
    for (const at of [0, long]) {
      for (const s of [-half, half]) {
        this.face([0, 0, 0], [at - half, s, 0], [at + half, s, 0], [at + half, s, foot], [at - half, s, foot]);
        this.face([0, 0, 0], [at + s, -half, 0], [at + s, half, 0], [at + s, half, foot], [at + s, -half, foot]);
      }
    }
    surface.glows = false;
  }
  private stones(): void {
    const { of: { wide, rise }, long, foot, top } = this, half = wide / 2, open = long / 2 - half;
    for (const at of [0, long]) { this.length(this.tone(at), [at - half, foot, top], [at + half, foot, top]); }
    for (const at of [-half, long + half]) {
      this.face(this.stone, [at, -half, foot], [at, half, foot], [at, half, top], [at, -half, top]);
    }
    // Of a round so great that it goes through its foot on either hand and its crown.
    const great = (open * open + rise * rise) / (2 * rise), turn = Math.asin(Math.min(1, open / great));
    const n = Math.max(7, Math.round(great * 2 * turn / 0.55) | 1), deep = Math.min(0.42, top - foot - rise + 0.2);
    const on = (i: number, far: number): readonly [number, number] => {
      const t = -turn + 2 * turn * i / n;
      return [long / 2 + far * Math.sin(t), foot + rise - great + far * Math.cos(t)];
    };
    for (let i = 0; i < n; i++) {
      const [a, b] = [on(i, great), on(i + 1, great)], far = great + deep;
      const [e, f, c, d] = [on(i + 0.05, great), on(i + 0.95, great), on(i + 0.05, far), on(i + 0.95, far)];
      const key = Math.abs(i - (n - 1) / 2) < 0.5, own = key ? ThingBrush.of3(this.stone, 1.5) : ThingBrush.of3(this.tone(i, 0, 0.2), 1.3);
      for (const s of [-half - 0.04, half + 0.04]) {
        this.face(own, [e[0], s, e[1]], [f[0], s, f[1]], [d[0], s, Math.min(top, d[1])], [c[0], s, Math.min(top, c[1])]);
      }
      this.length(ThingBrush.of3(this.tone(i, 1), 0.86), [a[0], a[1], top], [b[0], b[1], top]);
    }
    this.topped();
    if (!this.of.parapet) { for (const at of [this.of.from, this.of.to]) { this.capped(at); } }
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
    const { of: { wide, parapet = 0 }, long, top } = this, half = wide / 2;
    const n = Math.round((long + wide) / 0.95), step = (long + wide) / n;
    for (let i = 0; i < n; i++) {
      const [a, b] = [-half + i * step + 0.03, -half + (i + 1) * step - 0.03];
      const z = top + 0.02, rows = Math.max(1, Math.round(wide / 1.5)), deep = wide / rows;
      for (let j = 0; j < rows; j++) {
        const [near, off, own] = [-half + j * deep, j % 2 * step / 2, ThingBrush.of3(this.tone(i, 2 + j), parapet ? 0.8 : 1)];
        const [c, d] = [Math.min(a + off, long + half - 0.1), Math.min(b + off, long + half)];
        this.face(own, [c, near, z], [d, near, z], [d, near + deep - 0.05, z], [c, near + deep - 0.05, z]);
      }
      if (!parapet) { continue; }
      // Every other length of it stands higher.
      const high = top + parapet * (i % 2 ? 1 : 0.62);
      for (const s of [-1, 1]) {
        const [near, far] = [s * (half - 0.5), s * (half + 0.05)], c = this.tone(i, 3 + s);
        for (const at of [near, far]) { this.face(c, [a, at, top - 0.2], [b, at, top - 0.2], [b, at, high], [a, at, high]); }
        this.face(ThingBrush.of3(c, 1.1), [a, near, high], [b, near, high], [b, far, high], [a, far, high]);
        for (const at of [a, b]) { this.face(c, [at, near, top], [at, far, top], [at, far, high], [at, near, high]); }
      }
    }
  }
}
