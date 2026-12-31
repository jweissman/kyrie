import { Outline } from './outline';
import { Overhead } from './overhead';
import type { Box, FloorPlan, PlanFixture, PlanLeaving, PlanRoom, PlanWay, Point } from './plan-types';
import { PlanWalls } from './plan-walls';
import type { Pointed } from './pointing';
import { Brush } from './relief/brush';
import { Raised } from './relief/raised';
import { Stones } from './relief/stones';
import { Things } from './relief/things';
import { DoorsAndStairs } from './relief/ways';
import { Scan } from './scan';
import { Limbs } from './tree/limbs';
import { TreeRoots } from './tree/tree-roots';

type Line = readonly Point[];

// All that can be pointed at on a floor, the nearest first (Pointing). Each thing is painted by itself, small, as it is
// in the picture, and its outline is taken from that; so that what is outlined is what is seen, and no picture of the
// floor is needed. A thing is named by its room, its kind and where in the room it stands, and by nothing that is counted.
export class PointedAt {
  // How many points a square is across, where a thing is painted to be outlined; and how far the line may be off it.
  private static readonly unit = 16;
  private static readonly near = 1.2;
  private readonly rooms: ReadonlyMap<string, PlanRoom>;
  private constructor(private readonly plan: FloorPlan) { this.rooms = new Map(plan.rooms.map(r => [r.id, r])); }
  static all(plan: FloorPlan): Pointed[] {
    const of = new PointedAt(plan), standing = [...plan.fixtures.map(f => of.thing(f)), ...of.piers(), ...of.doors(), ...of.trees()];
    // What stands nearer is drawn over what it hides: the lower its foot is on the page, the nearer.
    standing.sort((a, b) => b.at[1] + b.at[3] - a.at[1] - a.at[3]);
    return [...standing, ...of.ways(), ...plan.rooms.map(r => of.room(r))].filter(p => p.outline.length > 2);
  }
  // Told from the corner of the room, or of the plan, which stay as they are whatever is added.
  private name(kind: string, [x, y]: Point, room?: string): string {
    const [left, top] = room === undefined ? this.plan.from : this.rooms.get(room)!.at;
    return `${room === undefined ? '' : `${room}/`}${kind}@${PointedAt.short(x - left)},${PointedAt.short(y - top)}`;
  }
  private static short(n: number): number { return Math.round(n * 100) / 100; }
  private thing(f: PlanFixture): Pointed {
    const { kind, room, at, of, why } = f, [x, y, w, h] = at, own = room === undefined ? {} : { room };
    const { outline, high } = this.painted([x - 2, y - 3, w + 4, h + 5], (on, lies) => { Things.one(this.plan, f, on, lies); });
    return { name: of === undefined ? this.name(kind, [x, y], room) : `${room === undefined ? '' : `${room}/`}${of}`,
      what: 'thing', kind, ...own, ...of !== undefined && { of }, at,
      outline: outline.length > 2 ? outline : PlanWalls.box([x, y], [x + w, y + h]), ...high && { high },
      why: why ?? { by: this.plan.shapes ? 'record' : 'use' } };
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
    return Overhead.of(this.plan).map(({ of, crown }, i): Pointed => {
      const { at: [x, y], trunk } = this.plan.shapes!.trees![i]!, { at: wood, from, thick, foot } = TreeRoots.of(this.plan.shapes!.trees![i]!);
      const wide = trunk * 0.54, { unit } = PointedAt, left = Math.floor(x - 2 * trunk), top = Math.floor(y - 2 * trunk), size = Math.ceil(4 * trunk) * unit;
      const on = new Uint8Array(size * size);
      for (const [n, [a, b, z]] of wood.entries()) {
        if (n && from[n] === -1) { continue; }
        const r = n < foot ? n < 5 ? wide : 0 : Math.max(0, Math.min(thick[n]!, thick[n]! + z)), [cx, cy] = [(x + a - left) * unit, (y + b - Math.max(0, z) * Limbs.lift - top) * unit];
        for (let j = Math.ceil(-r * unit); j <= r * unit; j++) {
          const half = Math.sqrt(Math.max(0, (r * unit) ** 2 - j * j)), row = Math.round(cy + j) * size;
          if (r > 0.1 && row >= 0 && row < on.length) { on.fill(1, row + Math.max(0, Math.round(cx - half)), row + Math.min(size, Math.round(cx + half) + 1)); }
        }
      }
      return { name: of, what: 'thing', kind: 'greattree', at: [x - wide, y - wide, 2 * wide, 2 * wide], high: 4, outline: PointedAt.traced(on, size, [left, top]), crown,
        why: { by: 'record' } };
    });
  }
  private doors(): Pointed[] {
    const { plan, plan: { doors, leaving, width } } = this, stone = Stones.of(plan);
    return [...doors.map(d => ({ way: d.way, kind: d.kind, at: [d.square % width, Math.floor(d.square / width)] as const,
      hang: (on: Brush): void => { DoorsAndStairs.door(plan, d, stone, on); } })),
    ...leaving.flatMap(l => l.door && l.mouth ? [{ way: l.id, kind: l.door, at: [l.at[0], l.at[1]] as const,
      hang: (on: Brush): void => { DoorsAndStairs.leaf(l, stone, on); } }] : [])].map(({ way, kind, at: [x, y], hang }): Pointed =>
      ({ name: `${way}/door`, what: 'door', kind, of: way, at: [x, y, 1, 1], ...this.painted([x - 3, y - 4, 7, 8], hang) }));
  }
  // The stairs and the ways, as far as they are not in the rooms they go between.
  private ways(): Pointed[] {
    const { plan: { ways, leaving, width } } = this;
    const stairs = leaving.map((l: PlanLeaving): Pointed => ({ name: l.id, what: l.by === 'passage' ? 'way' : 'stair', kind: l.by, room: l.room,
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
    const [xs, ys] = [line.map(p => p[0]), line.map(p => p[1])], [x, y] = [Math.min(...xs), Math.min(...ys)];
    return [x, y, Math.max(...xs) - x, Math.max(...ys) - y];
  }
  // The outline of what is painted within a box of the plan: as high as it stands, or, where nothing of it does, as it lies.
  private painted([x, y, w, h]: Box, paint: (on: Brush, lies: Brush) => void): { outline: Point[]; high: number } {
    const { unit } = PointedAt, from = { unit, left: x, top: y }, [wide, tall] = [Math.ceil(w * unit), Math.ceil(h * unit)];
    const on = new Brush(wide, tall, from), lies = new Brush(wide, tall, from), out = new Uint8Array(wide * tall);
    paint(on, lies);
    let most = 0;
    for (let s = 0; s < out.length; s++) {
      if (on.paint[s * 4 + 3]! <= 0.5) { continue; }
      const high = on.high[s]! * Raised.over;
      most = Math.max(most, high); PointedAt.up(out, s, [wide, high]);
    }
    if (!out.includes(1)) { for (let s = 0; s < out.length; s++) { out[s] = lies.paint[s * 4 + 3]! > 0.1 ? 1 : 0; } }
    return { outline: PointedAt.traced(out, wide, [x, y]), high: PointedAt.short(most / unit) };
  }
  // The outline of some shapes together, all of them standing as high.
  private static shaped(lines: readonly Line[], high: number): Point[] {
    const { unit } = this, [x, y, w, h] = this.bounds(lines.flat()), [left, top] = [Math.floor(x), Math.floor(y - high)];
    const [wide, tall] = [Math.ceil(x + w - left) * unit, Math.ceil(y + h - top) * unit], out = new Uint8Array(wide * tall);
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
  private static traced(on: Uint8Array, wide: number, [left, top]: Point): Point[] {
    const { unit, near } = this;
    return Outline.of(on, wide, near).map(([x, y]): Point => [this.short(left + x / unit), this.short(top + y / unit)]);
  }
}
