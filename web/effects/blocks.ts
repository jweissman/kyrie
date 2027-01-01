import type { Box, Point } from './effect-types';
import { Spans } from './spans';

// Something that stands: its foot upon the floor, going round; how high it is; and its outline as it is drawn, foot and
// top together. sprawls: whether it goes along the floor much further than it goes up, as the roots of a tree do, and
// has no one top: a wall has one, however long it is. shaped: it is no upright block but a thing with some shape of its
// own, as a statue is with its wings, and hides only what is behind its outline. All in squares.
export interface Block { foot: readonly Point[]; high: number; box: Box; drawn: readonly Point[]; sprawls?: boolean;
  shaped?: boolean }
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
    return new Blocks(pointed.filter(p => p.what === 'pier' || (p.high ?? 0) >= Blocks.least).flatMap((p): Block[] => {
      const ys = p.outline.map(q => q[1]!), high = p.high ?? p.at[1]! - Spans.least(ys);
      const middle = (Spans.least(ys) + Spans.most(ys)) / 2;
      const foot = p.outline.map(([x, y]) => [x!, y! < middle ? y! + high : y!] as const);
      const drawn = p.outline.map(([x, y]) => [x!, y!] as const);
      const sprawls = p.kind !== 'wall' && Spans.most(ys) - Spans.least(ys) > 4 * high;
      if (high < Blocks.least) { return []; }
      if (!sprawls && p.what === 'thing' && p.kind !== 'wall') {
        const base = Blocks.base(drawn, high);
        return [{ foot: base, high, box: Spans.box(base), drawn, shaped: true }];
      }
      return [{ foot, high, box: Spans.box(foot), drawn, ...sprawls && { sprawls } }];
    }));
  }
  // What such a thing stands on: as wide as its outline is at the floor, and as deep as it is drawn lower than it is
  // high.
  private static base(drawn: readonly Point[], high: number): Point[] {
    const [, t, , b] = Spans.box(drawn), deep = Math.max(0.2, b - t - high);
    const [l, , r] = Spans.box(drawn.filter(([, y]) => y >= b - Math.max(deep, 0.3 * (b - t))));
    return [[l, b - deep], [r, b - deep], [r, b], [l, b]];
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
  // How far one sees from a point, so many ways round it (from east, by south) and so far at the most. Asked anew in
  // every frame of each light that moves, of which there may be twenty: nothing is made for an edge, and one that is
  // wholly too far off is passed by first.
  around([x, y]: Point, ways: number, far: number): Float32Array {
    const out = new Float32Array(ways).fill(far), edges = this.beside(x, y, far);
    for (let i = 0; i < edges.length; i += 4) {
      const ax = edges[i]! - x, ay = edges[i + 1]! - y, bx = edges[i + 2]! - x, by = edges[i + 3]! - y;
      const off = ax > far && bx > far || ax < -far && bx < -far || ay > far && by > far || ay < -far && by < -far;
      if (!off) { Blocks.edge(out, [ax, ay], [bx, by]); }
    }
    return out;
  }
  // The edges that there may be so far about a place, by the large part of the floor that it is in: one that moves is
  // in the same for a while.
  private beside(x: number, y: number, far: number): Float64Array {
    const wide = Blocks.part * 2, i = Math.floor(x / wide), j = Math.floor(y / wide), by = Math.ceil(far / wide);
    const key = ((i + 4096) * 8192 + j + 4096) * 32 + Math.min(31, by), had = this.rounds.get(key);
    if (had) { return had; }
    if (by > 31) { return this.every; }
    const made = Blocks.some(this.every, [(i - by) * wide, (j - by) * wide, (i + 1 + by) * wide, (j + 1 + by) * wide]);
    this.rounds.set(key, made);
    return made;
  }
  // Those any of which may be within a box, each by its two ends.
  private static some(all: Float64Array, [l, t, r, d]: Box): Float64Array {
    const out: number[] = [];
    for (let i = 0; i < all.length; i += 4) {
      const ax = all[i]!, ay = all[i + 1]!, bx = all[i + 2]!, by = all[i + 3]!;
      if (Math.min(ax, bx) <= r && Math.max(ax, bx) >= l && Math.min(ay, by) <= d && Math.max(ay, by) >= t) {
        out.push(ax, ay, bx, by);
      }
    }
    return Float64Array.from(out);
  }
  private readonly rounds = new Map<number, Float64Array>();
  // One edge of an outline, by its ends from where one looks: only the ways that go through it are looked along.
  private static edge(out: Float32Array, [ax, ay]: Point, [bx, by]: Point): void {
    const ways = out.length, turn = 2 * Math.PI, dx = bx - ax, dy = by - ay, round = Blocks.round(ways);
    const from = Math.atan2(ay, ax), across = Math.atan2(by, bx) - from, long = ax * dy - ay * dx;
    const to = from + (across > Math.PI ? across - turn : across < -Math.PI ? across + turn : across);
    const last = Math.max(from, to) / turn * ways;
    for (let i = Math.ceil(Math.min(from, to) / turn * ways); i <= last; i++) {
      const k = (i % ways + ways) % ways, over = round[k * 2]! * dy - round[k * 2 + 1]! * dx;
      const off = Math.abs(over) < 1e-9 ? 0 : long / over;
      if (off > 0 && off < out[k]!) { out[k] = off; }
    }
  }
  // Each of so many ways, a length of one, across and down.
  private static round(ways: number): Float64Array {
    if (this.ways.length !== ways * 2) {
      this.ways = Float64Array.from({ length: ways * 2 }, (_, i) =>
        (i % 2 ? Math.sin : Math.cos)(Math.floor(i / 2) / ways * 2 * Math.PI));
    }
    return this.ways;
  }
  private static ways = new Float64Array();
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
    if (wide > 1 || tall > 1) { return this.every; }
    const key = ((x + 4096) * 8192 + y + 4096) * 4 + wide * 2 + tall, had = this.parts.get(key);
    if (had) { return had; }
    const made = Blocks.some(this.every, [x * part, y * part, (x + wide + 1) * part, (y + tall + 1) * part]);
    this.parts.set(key, made);
    return made;
  }
  // What of something stops a light: all its foot; but of what sprawls no more than the trunk in the middle of it,
  // for roots lie lower than whoever stands among them, and are lit over (DR-733).
  private static stops(this: void, { foot, drawn, sprawls }: Block): readonly Point[] {
    if (!sprawls) { return foot; }
    const [l, t, r, b] = Spans.box(drawn), x = (l + r) / 2, y = (t + b) / 2;
    const off = drawn.map(p => Math.hypot(p[0] - x, p[1] - y)), trunk = Spans.least(off) * 0.8;
    return drawn.filter((_, i) => i % 8 === 0).map(([px, py]) => {
      const by = trunk / Math.hypot(px - x, py - y);
      return [x + (px - x) * by, y + (py - y) * by] as const;
    });
  }
  private get every(): Float64Array {
    return this.whole ??= Float64Array.from(this.all.map(Blocks.stops).flatMap(foot =>
      foot.flatMap(([ax, ay], i) => [ax, ay, ...foot[(i + 1) % foot.length]!])));
  }
  private whole?: Float64Array;
}
