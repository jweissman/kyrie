import type { Box, Point } from './effect-types';
import { Spans } from './spans';

// Something that stands: its foot upon the floor, going round; how high it is; and its outline as it is drawn, foot and
// top together. sprawls: whether it goes along the floor much further than it goes up, as the roots of a tree do, and
// has no one top: a wall has one, however long it is. All in squares.
export interface Block { foot: readonly Point[]; high: number; box: Box; drawn: readonly Point[]; sprawls?: boolean }
interface Pointed { what?: string; kind?: string; at: readonly number[]; outline: readonly (readonly number[])[];
  high?: number }

// What stops a line across a floor, whether of light or of sight: the outlines of whatever stands on it as high as
// somebody. All plain values and nothing kept, so that a fire's light and what is hidden from an eye are one piece of
// work (DR-690).
export class Blocks {
  // Lower than this and it is looked and lit over.
  static readonly least = 1.2;
  // Squares to a side of each part of the floor that it is known for what stands there.
  private static readonly part = 4;
  private readonly parts = new Map<number, Float64Array>();
  constructor(readonly all: readonly Block[]) {}
  // From what can be pointed at in an arena, whose outline is of the thing as it is drawn: its foot below, and its top
  // the same again so much higher up the picture as it is high.
  static of(pointed: readonly Pointed[]): Blocks {
    return new Blocks(pointed.filter(p => p.what === 'pier' || (p.high ?? 0) >= Blocks.least).flatMap(p => {
      const ys = p.outline.map(q => q[1]!), high = p.high ?? p.at[1]! - Spans.least(ys);
      const middle = (Spans.least(ys) + Spans.most(ys)) / 2;
      const foot = p.outline.map(([x, y]) => [x!, y! < middle ? y! + high : y!] as const);
      const drawn = p.outline.map(([x, y]) => [x!, y!] as const);
      const sprawls = p.kind !== 'wall' && Spans.most(ys) - Spans.least(ys) > 4 * high;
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
  // Whether nothing stands between two points. Asked five times of each of a hundred who walk, among outlines of
  // hundreds of edges: nothing is made for it, and an edge wholly to one side of the line is passed by first.
  clear([ax, ay]: Point, [bx, by]: Point): boolean {
    const left = Math.min(ax, bx), right = Math.max(ax, bx), top = Math.min(ay, by), under = Math.max(ay, by);
    const edges = this.along(left, top, right, under);
    for (let i = 0; i < edges.length; i += 4) {
      const cx = edges[i]!, cy = edges[i + 1]!, dx = edges[i + 2]!, dy = edges[i + 3]!;
      if (cx < left && dx < left || cx > right && dx > right || cy < top && dy < top || cy > under && dy > under) {
        continue;
      }
      const one = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), two = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
      const three = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx), four = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
      if (one * two < 0 && three * four < 0) { return false; }
    }
    return true;
  }
  // The edges of whatever stands in the parts of the floor that a line goes through, if it is a short one; else all
  // there are. There may be hundreds of such lines to a frame, and dozens of pillars.
  private along(left: number, top: number, right: number, under: number): Float64Array {
    const { part } = Blocks, x = Math.floor(left / part), y = Math.floor(top / part);
    const wide = Math.floor(right / part) - x, tall = Math.floor(under / part) - y;
    if (wide > 1 || tall > 1) { return this.whole ??= this.edges([-Infinity, -Infinity, Infinity, Infinity]); }
    const key = ((x + 4096) * 8192 + y + 4096) * 4 + wide * 2 + tall, had = this.parts.get(key);
    if (had) { return had; }
    const made = this.edges([x * part, y * part, (x + wide + 1) * part, (y + tall + 1) * part]);
    this.parts.set(key, made);
    return made;
  }
  private whole?: Float64Array;
  // Those any of which may be within a box, each by its two ends.
  private edges([l, t, r, d]: Box): Float64Array {
    return Float64Array.from(this.all.flatMap(({ foot }) => foot.flatMap(([ax, ay], i) => {
      const [bx, by] = foot[(i + 1) % foot.length]!;
      return Math.min(ax, bx) <= r && Math.max(ax, bx) >= l && Math.min(ay, by) <= d && Math.max(ay, by) >= t
        ? [ax, ay, bx, by] : [];
    })));
  }
}
