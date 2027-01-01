import type { Box, Point } from './effect-types';
import { Spans } from './spans';

// Something that stands: its foot upon the floor, going round; how high it is; and its outline as it is drawn, foot and
// top together. sprawls: whether it goes along the floor much further than it goes up, as the roots of a tree do, and
// has no one top. All in squares.
export interface Block { foot: readonly Point[]; high: number; box: Box; drawn: readonly Point[]; sprawls?: boolean }
interface Pointed { what?: string; at: readonly number[]; outline: readonly (readonly number[])[]; high?: number }

// What stops a line across a floor, whether of light or of sight: the outlines of whatever stands on it as high as
// somebody. All plain values and nothing kept, so that a fire's light and what is hidden from an eye are one piece of
// work (DR-690).
export class Blocks {
  // Lower than this and it is looked and lit over.
  static readonly least = 1.2;
  // Squares to a side of each part of the floor that it is known for what stands there.
  private static readonly part = 4;
  private readonly parts = new Map<number, readonly Block[]>();
  constructor(readonly all: readonly Block[]) {}
  // From what can be pointed at in an arena, whose outline is of the thing as it is drawn: its foot below, and its top
  // the same again so much higher up the picture as it is high.
  static of(pointed: readonly Pointed[]): Blocks {
    return new Blocks(pointed.filter(p => p.what === 'pier' || (p.high ?? 0) >= Blocks.least).flatMap(p => {
      const ys = p.outline.map(q => q[1]!), high = p.high ?? p.at[1]! - Spans.least(ys);
      const middle = (Spans.least(ys) + Spans.most(ys)) / 2;
      const foot = p.outline.map(([x, y]) => [x!, y! < middle ? y! + high : y!] as const);
      const drawn = p.outline.map(([x, y]) => [x!, y!] as const);
      const sprawls = Spans.most(ys) - Spans.least(ys) > 4 * high;
      return high < Blocks.least ? [] : [{ foot, high, box: Spans.box(foot), drawn, ...sprawls && { sprawls } }];
    }));
  }
  // The outlines, as they are drawn, of whatever stands at all within a box: a way about them on a canvas, by where
  // the floor's corner is on it and its points to a square. lap: how much of their foot is left out.
  traced(on: CanvasRenderingContext2D, [x, y, scale]: readonly [number, number, number], within?: Box, lap = 0): void {
    for (const { drawn, box: [, , , b] } of within ? this.near(within) : this.all) {
      const middle = (Spans.least(drawn.map(p => p[1])) + b) / 2;
      Blocks.line(on, drawn.map(([px, py]) => [px, py > middle ? py - lap : py] as const), [x, y, scale]);
    }
  }
  // Those any of which is within a box, as it is drawn.
  near([left, top, right, bottom]: Box): Block[] {
    return this.all.filter(({ high, box: [l, t, r, b] }) => l < right && r > left && t - high < bottom && b > top);
  }
  static path(on: CanvasRenderingContext2D, line: readonly Point[], at: readonly [number, number, number]): void {
    on.beginPath();
    Blocks.line(on, line, at);
  }
  private static line(on: CanvasRenderingContext2D, line: readonly Point[],
    [x, y, scale]: readonly [number, number, number]): void {
    for (const [i, [px, py]] of line.entries()) { on[i ? 'lineTo' : 'moveTo'](x + px * scale, y + py * scale); }
    on.closePath();
  }
  // How far one sees from a point, so many ways round it (from east, by south) and so far at the most.
  around([x, y]: Point, ways: number, far: number): Float32Array {
    const out = new Float32Array(ways).fill(far);
    const near = this.all.filter(({ box: [l, t, r, b] }) => l < x + far && r > x - far && t < y + far && b > y - far);
    for (const { foot } of near) {
      for (const [i, a] of foot.entries()) { Blocks.edge(out, [x, y], [a, foot[(i + 1) % foot.length]!]); }
    }
    return out;
  }
  // One edge of an outline: only the ways that go through it are looked along.
  private static edge(out: Float32Array, [x, y]: Point, [a, b]: readonly [Point, Point]): void {
    const ways = out.length, turn = 2 * Math.PI, [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const from = Math.atan2(a[1] - y, a[0] - x), across = Math.atan2(b[1] - y, b[0] - x) - from;
    const wide = across > Math.PI ? across - turn : across < -Math.PI ? across + turn : across;
    const [first, last] = [Math.min(from, from + wide), Math.max(from, from + wide)].map(n => n / turn * ways);
    for (let i = Math.ceil(first!); i <= last!; i++) {
      const at = i / ways * turn, [cx, cy] = [Math.cos(at), Math.sin(at)], over = cx * dy - cy * dx;
      const long = Math.abs(over) < 1e-9 ? 0 : ((a[0] - x) * dy - (a[1] - y) * dx) / over;
      const k = (i % ways + ways) % ways;
      if (long > 0 && long < out[k]!) { out[k] = long; }
    }
  }
  // Whether nothing stands between two points.
  clear(a: Point, b: Point): boolean {
    const [left, right] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])];
    const [top, under] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])];
    for (const { foot, box } of this.along(left, top, right, under)) {
      if (right < box[0] || left > box[2] || under < box[1] || top > box[3]) { continue; }
      if (foot.some((p, i) => Blocks.cross([a, b], [p, foot[(i + 1) % foot.length]!]))) { return false; }
    }
    return true;
  }
  // Whatever stands in the parts of the floor that a line goes through, if it is a short one; else all there is. There
  // may be hundreds of such lines to a frame, and dozens of pillars.
  private along(left: number, top: number, right: number, under: number): readonly Block[] {
    const { part } = Blocks, x = Math.floor(left / part), y = Math.floor(top / part);
    const wide = Math.floor(right / part) - x, tall = Math.floor(under / part) - y;
    if (wide > 1 || tall > 1) { return this.all; }
    const key = ((x + 4096) * 8192 + y + 4096) * 4 + wide * 2 + tall, had = this.parts.get(key);
    if (had) { return had; }
    const [l, t, r, d] = [x * part, y * part, (x + wide + 1) * part, (y + tall + 1) * part];
    const made = this.all.filter(({ box }) => box[0] <= r && box[2] >= l && box[1] <= d && box[3] >= t);
    this.parts.set(key, made);
    return made;
  }
  private static cross([a, b]: readonly [Point, Point], [c, d]: readonly [Point, Point]): boolean {
    return Blocks.side(a, b, c) * Blocks.side(a, b, d) < 0 && Blocks.side(c, d, a) * Blocks.side(c, d, b) < 0;
  }
  private static side(p: Point, q: Point, r: Point): number {
    return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  }
}
