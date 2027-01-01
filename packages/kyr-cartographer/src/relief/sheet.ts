import type { Box, FloorPlan, Point } from '../plan-types';
import { PlanSeams } from '../plan-seams';
import { PlanWalls } from '../plan-walls';
import { RoomCut } from '../room-cut';
import { Brush } from './brush';
import { Coarse } from './coarse';
import type { Field } from './field';
import { Finishes } from './finishes';
import { Grain } from './grain';
import { Mask } from './mask';
import { Stones, type Stone } from './stones';

// The paper a floor is painted on: how many points a square of the plan is across, which square it begins at, and all
// that is open of the floor, a point at a time.
export class Sheet {
  readonly wide: number;
  readonly tall: number;
  // How far along and down the whole picture this one begins, in points, where it is a part of that.
  readonly off: Point;
  readonly stone: Stone;
  readonly finishes?: Finishes;
  readonly cave: boolean;
  // How high its walls stand over the floor, how thick they are, and how far down the foot of it goes, in squares; and
  // how much of its walls is gone, of one.
  readonly wall: { tall: number; thick: number; foot: number; worn: number; pier: number };
  // How much of each point is floor; and how much is, but for the ways out of a building, which have no wall beyond
  // them.
  readonly open: Field;
  readonly within: Field;
  // The squares whose stone is cut larger than the rest, or smaller; and where there is no floor but the land, four
  // points to a square.
  readonly paved: ReadonlyMap<number, 'slabs' | 'setts'>;
  readonly ground?: Field;
  // The points that are to be seen of it, or are so near them that they may be (PlanRelief): what is laid on the rest
  // is laid for nothing.
  get near(): readonly [left: number, top: number, right: number, foot: number] {
    const { unit, wide, tall, from: { left, top }, how: { part } } = this, far = Sheet.about;
    if (!part) { return [0, 0, wide, tall]; }
    const [x, y, w, h] = part;
    return [Math.max(0, (x - far - left) * unit), Math.max(0, (y - far - top) * unit),
      Math.min(wide, (x + w + far - left) * unit), Math.min(tall, (y + h + far - top) * unit)];
  }
  private static readonly about = 6;
  // How near a wall is to where an event has gone through it, four points to a square.
  readonly broken?: Field;
  constructor(readonly plan: FloorPlan, readonly unit: number,
    readonly from: { left: number; top: number; across: number; down: number },
    readonly how: { corner: Point; close?: boolean; cold?: boolean; part?: Box } = { corner: [from.left, from.top] }) {
    const { corner } = how;
    this.off = [Math.round((from.left - corner[0]) * unit), Math.round((from.top - corner[1]) * unit)];
    this.wide = Math.round(from.across * unit); this.tall = Math.round(from.down * unit);
    const { made, shapes } = plan;
    this.stone = Stones.of(plan); this.cave = made === 'cave';
    const finishes = Finishes.in(plan, this.stone);
    if (finishes) { this.finishes = finishes; }
    this.wall = { tall: shapes?.wall ?? 1.05, thick: shapes?.thick ?? (made === 'cave' ? 0.42 : 0.34),
      foot: shapes?.foot ?? 1.15, worn: shapes?.worn ?? 0, pier: shapes?.piers ?? shapes?.wall ?? 1.05 };
    const bare = this.bare(shapes?.marks ?? []);
    if (bare) { this.ground = bare; }
    if (shapes?.breaches?.length) { this.broken = this.breached(shapes.breaches); }
    this.paved = this.paving(); this.within = this.opened(); this.open = this.gone(this.within);
  }
  // Where there is no floor but the land: what is laid on it after is not bare.
  private bare(marks: NonNullable<FloorPlan['shapes']>['marks']): Field | undefined {
    const first = marks.findIndex(m => m.lies === 'ground');
    if (first < 0) { return undefined; }
    const paved = marks.slice(first).filter(m => m.lies === 'slabs' || m.lies === 'setts');
    return this.coarse().with(...marks.filter(m => m.lies === 'ground').map(m => m.at))
      .without(...paved.map(m => m.at)).field.blurred(1, 1);
  }
  private paving(): Map<number, 'slabs' | 'setts'> {
    const { plan: { width, shapes } } = this, out = new Map<number, 'slabs' | 'setts'>();
    for (const { at, lies } of shapes?.marks ?? []) {
      if (lies !== 'slabs' && lies !== 'setts') { continue; }
      const [l, t, r, f] = at.reduce<Box>(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x),
        Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity]);
      for (let y = Math.floor(t); y < f; y++) {
        for (let x = Math.floor(l); x < r; x++) {
          if (PlanWalls.holds(at, x + 0.5, y + 0.5)) { out.set(y * width + x, lies); }
        }
      }
    }
    return out;
  }
  brush(): Brush { return new Brush(this.wide, this.tall, { unit: this.unit, left: this.from.left,
    top: this.from.top }); }
  // A plain row of the picture, to read a grain or a field into.
  row(): Float32Array { return new Float32Array(this.wide); }
  // The grain of a stone, of so many squares from one height of it to the next. Seen close it is finer than an eye can
  // count, or its heights would show as so many little squares.
  stoneGrain(by: number, which: number): Grain {
    const { unit, how: { close } } = this;
    return close ? Grain.of(1.5 + by * 2, which, 0.55) : Grain.of(unit * by, which);
  }
  // A row of a grain, lying as it does on the whole picture.
  grain(of: Grain, y: number, row: Float32Array): void { of.read(y + this.off[1], row, this.off[0]); }
  // Which square of the plan the first point of a row or a column is on; a square past its edge is none.
  square(x: number, y: number): number {
    const { plan: { width, height }, from: { left, top } } = this, i = x + left, j = y + top;
    return i < 0 || j < 0 || i >= width || j >= height ? -1 : j * width + i;
  }
  private mask(): Mask { return new Mask(this.wide, this.tall, { unit: this.unit, ...this.from }); }
  private opened(): Field {
    const { plan, unit, cave } = this, holed = plan.rooms.filter(r => RoomCut.of(r).length);
    const apart = new Set<unknown>([...holed.map(r => r.outline), ...this.outs()]);
    const whole = this.mask().with(...PlanWalls.of(plan).filter(shape => !apart.has(shape))).field;
    // What is cut out of the one room may be another.
    for (const r of holed) { whole.most(this.mask().with(r.outline).without(...RoomCut.of(r)).field); }
    if (this.broken) { this.ragged(whole, this.broken); }
    if (plan.made === 'built') { return this.parted(whole); }
    // Rock that was cut or worn has no straight edge to it, and none that is quite the same twice.
    const rough = cave ? 1 : 0.35, soft = whole.blurred(unit * 0.16 * rough + 0.6), a = this.row(), b = this.row();
    const [large, small] = [Grain.of(unit * 0.9, 1), Grain.of(unit * 0.35, 2)];
    for (let y = 0; y < this.tall; y++) {
      this.grain(large, y, a); this.grain(small, y, b);
      for (let x = 0, s = y * this.wide; x < this.wide; x++, s++) {
        const v = soft.at[s]!;
        whole.at[s] = v <= 0.02 ? 0 : v >= 0.98 ? 1
          : Math.min(1, Math.max(0, (v - 0.5 + (a[x]! * 0.6 + b[x]! * 0.4 - 0.5) * 0.42 * rough) * 6 + 0.5));
      }
    }
    return this.parted(whole);
  }
  // Where the ways out of a building go through its walls, and those that go on to what is not known; and what is left
  // standing in the open of one that is broken off.
  private outs(): readonly (readonly Point[])[] {
    const { ways, leaving, shapes } = this.plan;
    return [...leaving.flatMap(l => l.by === 'passage' ? l.mouth ?? [] : []),
      ...ways.flatMap(w => w.open === undefined && !(w.stopped && shapes?.land !== 'under') ? [] : w.mouth ?? [])];
  }
  private gone(within: Field): Field {
    const outs = this.outs();
    if (!outs.length) { return within; }
    const open = this.mask().with(...outs).field;
    open.most(within);
    return open;
  }
  // A mask of the whole of it, drawn small: four points to a square.
  coarse(): Mask { return new Mask(this.from.across * 4, this.from.down * 4, { unit: 4, ...this.from }); }
  private breached(breaches: readonly (readonly Point[])[]): Field {
    return this.coarse().with(...breaches).field.blurred(1.4);
  }
  // Open where a wall was broken through, and its edge as broken.
  private ragged(whole: Field, broken: Field): void {
    const near = new Coarse(broken, this.unit / 4, this.wide), a = this.row(), b = this.row();
    const [large, small] = [Grain.of(this.unit, 13), Grain.of(this.unit * 0.35, 14)];
    for (let y = 0; y < this.tall; y++) {
      const by = near.read(y);
      this.grain(large, y, a); this.grain(small, y, b);
      for (let x = 0, s = y * this.wide; x < this.wide; x++, s++) {
        if (by[x]! < 0.05) { continue; }
        const much = (by[x]! - 0.42 + (a[x]! - 0.5) * 0.4 + (b[x]! - 0.5) * 0.25) * 8 + 0.5;
        whole.at[s] = Math.max(whole.at[s]!, Math.min(1, Math.max(0, much)));
      }
    }
  }
  // With the rock put back between what lies side by side and is not joined.
  private parted(open: Field): Field {
    const seams = PlanSeams.of(this.plan);
    if (!seams.length) { return open; }
    const rock = this.mask().with(...seams).field;
    for (let s = 0; s < open.at.length; s++) { open.at[s]! *= 1 - rock.at[s]!; }
    return open;
  }
}
