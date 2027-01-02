import { Candles } from './candles';
import { Outline } from './outline';
import { Overhead } from './overhead';
import type { Box, FloorPlan, PlanFixture, PlanLeaving, PlanRoom, PlanWay, Point } from './plan-types';
import { PlanSolids } from './plan-solids';
import { PlanWalls } from './plan-walls';
import type { Pointed } from './pointing';
import { Brush } from './relief/brush';
import { Grown } from './relief/grown';
import { Raised } from './relief/raised';
import { Stones } from './relief/stones';
import { Surface } from './relief/surface';
import { Things } from './relief/things';
import { DoorsAndStairs } from './relief/ways';
import { Scan } from './scan';
import { Crown } from './tree/crown';
import { TreeRoots } from './tree/tree-roots';

type Line = readonly Point[];

// All that can be pointed at on a floor, the nearest first (Pointing). Each thing is painted by itself, small, as it is
// in the picture, and its outline is taken from that; so that what is outlined is what is seen, and no picture of the
// floor is needed. A thing is named by its room, its kind and where in the room it stands, and by nothing that is
// counted.
export class PointedAt {
  // How many points a square is across, where a thing is painted to be outlined; and how far the line may be off it.
  private static readonly unit = 16;
  private static readonly near = 1.2;
  // The same for a tree, whose edge is ragged, and of which there may be hundreds.
  private static readonly leafy = 7;
  private readonly rooms: ReadonlyMap<string, PlanRoom>;
  private constructor(private readonly plan: FloorPlan) { this.rooms = new Map(plan.rooms.map(r => [r.id, r])); }
  static all(plan: FloorPlan): Pointed[] {
    const of = new PointedAt(plan);
    const standing = [...plan.fixtures.map(f => of.thing(f)), ...of.piers(), ...of.doors(), ...of.trees()];
    // What stands nearer is drawn over what it hides: the lower its foot is on the page, the nearer.
    standing.sort((a, b) => b.at[1] + b.at[3] - a.at[1] - a.at[3]);
    return [...standing, ...of.ways(), ...plan.rooms.map(r => of.room(r))].filter(p => p.outline.length > 2);
  }
  // The name of one thing on it; and how high one stands as it is drawn, in squares.
  static named(plan: FloorPlan, f: PlanFixture): string { return new PointedAt(plan).called(f); }
  static high(plan: FloorPlan, f: PlanFixture): number { return new PointedAt(plan).thing(f).high ?? 0; }
  private called({ kind, room, at: [x, y], of }: PlanFixture): string {
    return of === undefined ? this.name(kind, [x, y], room) : `${room === undefined ? '' : `${room}/`}${of}`;
  }
  // Told from the corner of the room, or of the plan, which stay as they are whatever is added.
  private name(kind: string, [x, y]: Point, room?: string): string {
    const [left, top] = room === undefined ? this.plan.from : this.rooms.get(room)!.at;
    return `${room === undefined ? '' : `${room}/`}${kind}@${PointedAt.short(x - left)},${PointedAt.short(y - top)}`;
  }
  private static short(n: number): number { return Math.round(n * 100) / 100; }
  private thing(f: PlanFixture): Pointed {
    const { kind, room, at, of, why } = f, [x, y, w, h] = at, own = room === undefined ? {} : { room };
    // What is told of as it stands is outlined by that, and by no picture.
    if (f.high !== undefined) {
      const line = PointedAt.stood(f), high = PointedAt.short(f.high * Surface.rise);
      return { name: this.called(f), what: 'thing', kind, ...own, ...of !== undefined && { of }, at: PointedAt.bounds(line),
        outline: PointedAt.shaped([line], high), ...high && { high }, why: why ?? { by: 'record' } };
    }
    const paths: Point[][] = [], candles = kind === 'candles';
    const bounds: Box = candles ? [x + w / 2 - 0.5, y + h / 2 - 0.75, 1, 1] : [x - 2, y - 3, w + 4, h + 5];
    const { outline, high } = this.painted(bounds,
      (on, lies) => { Things.one(this.plan, f, { on, lies }); }, Grown.isTree(kind) ? PointedAt.leafy
        : candles ? 64 : undefined, candles ? paths : undefined);
    return { name: this.called(f),
      what: 'thing', kind, ...paths.length && { paths }, ...own, ...of !== undefined && { of },
      at: candles ? Candles.foot(x + w / 2, y + h / 2) : at,
      outline: outline.length > 2 ? outline : PlanWalls.box([x, y], [x + w, y + h]), ...high && { high },
      why: why ?? { by: this.plan.shapes ? 'record' : 'use' } };
  }
  // The line of its foot, which is round or square.
  private static stood(f: PlanFixture): Point[] {
    const [x, y, w, h] = PlanSolids.foot(f), r = w / 2;
    return PlanSolids.is(f.kind) ? Array.from({ length: 12 }, (_, i): Point => [x + r + r * Math.cos(i * Math.PI / 6),
      y + h / 2 + r * Math.sin(i * Math.PI / 6)]) : PlanWalls.box([x, y], [x + w, y + h]);
  }
  private piers(): Pointed[] {
    const { plan: { rooms, shapes } } = this, high = shapes?.piers ?? shapes?.wall ?? 1.05;
    return rooms.flatMap(({ id, piers = [] }) => piers.map((line): Pointed => {
      const at = PointedAt.bounds(line);
      return { name: this.name('pier', [at[0], at[1]], id), what: 'pier', kind: 'pier', room: id, at,
        outline: PointedAt.shaped([line], high), high, why: { by: 'record' } };
    }));
  }
  // A great tree, told by its trunk where it stands and by all of its crown where that is not seen through.
  private trees(): Pointed[] {
    const trees = Crown.over(this.plan.shapes?.trees), { unit } = PointedAt;
    return Overhead.trees(this.plan).map(({ of, crown }, i): Pointed => {
      const { at: [x, y], trunk } = trees[i]!, half = trunk * TreeRoots.wide;
      const { on, wide, corner } = TreeRoots.of(trees[i]!).seen(unit);
      return { name: of, what: 'thing', kind: 'greattree', at: [x - half, y - half, 2 * half, 2 * half], high: 4,
        outline: PointedAt.traced(on, wide, corner), crown, why: { by: 'record' } };
    });
  }
  private doors(): Pointed[] {
    const { plan, plan: { doors, leaving, width } } = this, stone = Stones.of(plan);
    return [...doors.map(d => this.door(d.way, d.kind, [[d.square % width, Math.floor(d.square / width)]],
      on => { DoorsAndStairs.door(plan, d, stone, on); })),
    ...leaving.flatMap(l => l.door && l.mouth
      ? [this.door(l.id, l.door, [[l.at[0], l.at[1]], ...l.mouth.flat()],
        on => { DoorsAndStairs.leaf(l, stone, on); })] : [])];
  }
  // at: where it hangs, and of one as wide as a gate all that it is hung in.
  private door(way: string, kind: string, [[x, y], ...mouth]: readonly [Point, ...Point[]],
    hang: (on: Brush) => void): Pointed {
    const [l, t, w, h] = PointedAt.bounds([[x, y], ...mouth]);
    const left = Math.min(x - 3, Math.floor(l) - 1), top = Math.min(y - 4, Math.floor(t) - 3);
    const wide = Math.max(x + 4, Math.ceil(l + w) + 1) - left, deep = Math.max(y + 4, Math.ceil(t + h) + 1) - top;
    return { name: `${way}/door`, what: 'door', kind, of: way, at: [x, y, 1, 1],
      ...this.painted([left, top, wide, deep], hang) };
  }
  // The stairs and the ways, as far as they are not in the rooms they go between.
  private ways(): Pointed[] {
    const { plan: { ways, leaving, width } } = this;
    const stairs = leaving.map((l: PlanLeaving): Pointed =>
      ({ name: l.id, what: l.by === 'passage' ? 'way' : 'stair', kind: l.by, room: l.room,
      of: l.id, at: l.at, outline: PointedAt.shaped(l.mouth ?? [PointedAt.square(l.at)], 0) }));
    return [...stairs, ...ways.flatMap((w: PlanWay): Pointed[] => {
      const inner = w.squares.slice(1, w.open === undefined && !w.stopped ? -1 : undefined);
      const lines = w.mouth ?? inner.map(s => PointedAt.square([s % width, Math.floor(s / width), 1, 1]));
      return lines.length ? [{ name: w.id, what: 'way', kind: w.kind, of: w.id, at: PointedAt.bounds(lines.flat()),
        outline: PointedAt.shaped(lines, 0) }] : [];
    })];
  }
  private room(room: PlanRoom): Pointed {
    const { id, use, at, hole, wells = [] } = room, holes = [...hole ? [hole] : [], ...wells];
    return { name: id, what: 'room', kind: use, at, outline: PlanWalls.line(room), ...holes.length && { holes } };
  }
  private static square([x, y, w, h]: Box): Point[] { return PlanWalls.box([x, y], [x + w, y + h]); }
  private static bounds(line: Line): Box {
    const [l, t, r, f] = line.reduce<Box>(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x),
      Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity]);
    return [l, t, r - l, f - t];
  }
  // The outline of what is painted within a box of the plan: as high as it stands, or, where nothing of it does, as it
  // lies. unit: how many points to a square of it.
  private painted([x, y, w, h]: Box, paint: (on: Brush, lies: Brush) => void, unit = PointedAt.unit,
    paths?: Point[][]): { outline: Point[]; high: number } {
    const from = { unit, left: x, top: y }, wide = Math.ceil(w * unit);
    const tall = Math.ceil(h * unit), on = new Brush(wide, tall, from), lies = new Brush(wide, tall, from);
    const out = new Uint8Array(wide * tall);
    paint(on, lies);
    let most = PointedAt.faced(out, on);
    for (let s = 0; s < out.length; s++) {
      if (on.paint[s * 4 + 3]! <= 0.5) { continue; }
      const high = on.high[s]! * Raised.over;
      most = Math.max(most, high); PointedAt.up(out, s, [wide, high]);
    }
    if (!out.includes(1)) { for (let s = 0; s < out.length; s++) { out[s] = lies.paint[s * 4 + 3]! > 0.1 ? 1 : 0; } }
    if (paths) {
      for (const line of Outline.paths(out, wide, 0.8)) {
        paths.push(line.map(([a, b]) => [PointedAt.short(x + a / unit), PointedAt.short(y + b / unit)]));
      }
    }
    return { outline: PointedAt.traced(out, wide, [x, y], unit), high: PointedAt.short(most / unit) };
  }
  // Every point that is seen of what is made of faces (Surface), each told by the row that its foot is on; and how high
  // the highest stands over that.
  private static faced(out: Uint8Array, { surfaces, wide }: Brush): number {
    let most = 0;
    for (const [foot, row] of surfaces ?? []) {
      for (let i = 0; i < row.length; i += 6) {
        const x = row[i]!, y = row[i + 1]!;
        if (y >= 0) { out[y * wide + x] = 1; most = Math.max(most, foot - y); }
      }
    }
    return most;
  }
  // The outline of some shapes together, all of them standing as high.
  private static shaped(lines: readonly Line[], high: number): Point[] {
    const { unit } = this, [x, y, w, h] = this.bounds(lines.flat()), left = Math.floor(x), top = Math.floor(y - high);
    const wide = Math.ceil(x + w - left) * unit, tall = Math.ceil(y + h - top) * unit;
    const out = new Uint8Array(wide * tall);
    for (const line of lines) {
      Scan.each(line.map(([a, b]): Point => [(a - left) * unit, (b - top) * unit]), [wide, tall], (from, to) => {
        for (let s = from; s < to; s++) { this.up(out, s, [wide, high * unit]); }
      });
    }
    return this.traced(out, wide, [left, top]);
  }
  // A point of it, and as many over that on the page as it is high.
  private static up(out: Uint8Array, s: number, [wide, high]: readonly [number, number]): void {
    for (let k = Math.round(high), at = s; k >= 0 && at >= 0; k--, at -= wide) { out[at] = 1; }
  }
  private static traced(on: Uint8Array, wide: number, [left, top]: Point, unit = this.unit): Point[] {
    return Outline.of(on, wide, this.near).map(([x, y]): Point =>
      [this.short(left + x / unit), this.short(top + y / unit)]);
  }
}
