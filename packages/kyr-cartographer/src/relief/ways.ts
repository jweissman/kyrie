import type { Box, FloorPlan, PlanDoor, PlanLeaving, PlanWay, Point, Side } from '../plan-types';
import { Ground } from '../ground';
import { PlanMouths } from '../plan-mouths';
import type { Brush, Colour } from './brush';
import { Doors } from './doors';
import type { Sheet } from './sheet';
import { StairCut } from './stair-cut';
import { StairUp } from './stair-up';
import type { Stone } from './stones';
import { StairShape } from '../stair-shape';

// Where a way off a floor is painted: what stands there, what lies there, and the colour of the floor.
interface Painted { on: Brush; lies: Brush; floor: Colour }

// The ways on that a floor is left by, its stairs and its holes; and its doors, each hung where it stands (Doors).
export class DoorsAndStairs {
  static of(sheet: Sheet, on: Brush, lies: Brush): void {
    const { plan } = sheet;
    for (const d of plan.doors) {
      this.door(plan, d, sheet.stone, on);
    }
    for (const w of plan.ways) {
      // On to what is not known it goes off into the dark.
      if (w.open !== undefined && w.mouth && !w.stopped) {
        this.off(w.mouth.at(-1)!, w.toward ?? [Ground.dx[w.open], Ground.dy[w.open]], [sheet], lies);
      }
      for (const s of w.over) { this.crossing(sheet, w.squares.includes(s + 1), s, { on, lies }); }
    }
    for (const l of plan.leaving) { this.left(l, sheet, { on, lies }); }
  }
  // A door on a way of the floor, and one that the floor is left by.
  static door({ ways, width }: FloorPlan, door: PlanDoor, stone: Stone, on: Brush): void {
    const way = ways.find(w => w.id === door.way);
    Doors.hang(stone, door, way?.mouth
      ? Doors.hung(way.mouth, this.toward(way, width), this.middle(door.square, width)) : Doors.edge(door, width), on);
  }
  static leaf({ at: [x, y], side, door, mouth, shut }: PlanLeaving, stone: Stone, on: Brush): void {
    Doors.hang(stone, { kind: door!, ...shut && { shut } },
      Doors.hung(mouth!, [Ground.dx[side], Ground.dy[side]], [x + 0.5, y + 0.5]), on);
  }
  private static middle(s: number, width: number): Point { return [s % width + 0.5, Math.floor(s / width) + 0.5]; }
  // Where a way goes from its first square; of one with a bend in it, over its last two.
  private static toward({ squares, mouth }: PlanWay, width: number): Point {
    const from = this.middle(squares.at(mouth!.length > 1 ? -2 : 0)!, width), to = this.middle(squares.at(-1)!, width);
    return [to[0] - from[0], to[1] - from[1]];
  }
  // A way off the floor; and, of one that nobody can go by now, what is across it.
  private static left(l: PlanLeaving, sheet: Sheet, { on, lies }: { on: Brush; lies: Brush }): void {
    const { plan, stone: { floor } } = sheet, middle: Point = [l.at[0] + 0.5, l.at[1] + 0.5];
    const paint: Painted = { on, lies, floor };
    if (l.inside) {
      if (l.mouth) { this.climb(l, paint, false); } else { this.hole(l, lies, floor); }
      if (l.shut) { Doors.lid(l.at, on); }
      return;
    }
    if (!l.mouth) { this.edged(l, paint); }
    else if (l.by !== 'passage') { this.flight(l, paint); }
    else if (!l.door && l.dark) { this.off(l.mouth[0]!, [Ground.dx[l.side], Ground.dy[l.side]], [sheet, 2], lies); }
    else if (!l.door && plan.shapes?.land === 'under') { this.edged(l, paint); }
    const edge = l.mouth ? Doors.hung(l.mouth, [Ground.dx[l.side], Ground.dy[l.side]], middle) : Doors.before(l);
    if (l.door && l.mouth) { this.leaf(l, sheet.stone, on); }
    else if (l.shut) { Doors.across(edge, on); }
  }
  // One way going over another: its floor carried across between two low walls, and the other coming to it on either
  // side going down into the dark. Nobody turns off from the one to the other there, and it is seen that nobody does.
  private static crossing({ plan: { width }, stone: { rock, floor } }: Sheet, level: boolean, square: number,
    { on, lies }: { on: Brush; lies: Brush }): void {
    const from: Point = [square % width, Math.floor(square / width)], steps = 9;
    for (let i = 0; i < steps; i++) {
      const deep = { colour: [6, 6, 8], dark: 0.88 * ((i + 1) / steps) ** 1.4 } as const, wide = 1 / steps;
      lies.box(this.along(from, level, [0, i * wide - 1, 1, wide]), deep, 0);
      lies.box(this.along(from, level, [0, 2 - (i + 1) * wide, 1, wide]), deep, 0);
    }
    lies.box(this.along(from, level, [-0.5, 0, 2, 1]), { colour: this.toned(floor, 1.12), dark: 0.8 }, 0);
    const [joint, stone] = [{ colour: this.toned(floor, 0.62) }, { colour: this.toned(rock, 1.9), high: 0.3 }];
    for (const q of [-0.5, 0, 0.5, 1, 1.5]) { lies.box(this.along(from, level, [q - 0.025, 0, 0.05, 1]), joint, 0); }
    for (const q of [-0.09, 0.91]) { on.box(this.along(from, level, [-0.42, q, 1.84, 0.18]), stone, 0.03); }
  }
  // A box told along a way and aside from it, on a way that runs level across the page or down it.
  private static along([x, y]: Point, level: boolean, [along, aside, long, wide]: Box): Box {
    return level ? [x + along, y + aside, long, wide] : [x + aside, y + along, wide, long];
  }
  private static toned([r, g, b]: Colour, by: number): Colour { return [r * by, g * by, b * by]; }
  // What of a way is in the wall, or so much of its end, going on into the dark.
  private static off(line: readonly Point[], to: Point,
    [{ wall: { thick }, stone: { floor } }, much = thick]: readonly [sheet: Sheet, much?: number], on: Brush): void {
    const [from, end] = PlanMouths.reach(line, to), long = Math.min(end - from, much), n = much === thick ? 5 : 16;
    for (let i = 0; i < n; i++) {
      const at = end - long * (1 - i / n), part = PlanMouths.between(line, to, [at, at + long / n + 0.02]);
      if (part.length > 2) { on.shape(part, { colour: this.toned(floor, 0.95 - 0.88 * (i + 0.5) / n) }); }
    }
  }
  private static bounds(line: readonly Point[]): Box {
    const [l, t, r, f] = line.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x),
      Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity]);
    return [l!, t!, r! - l!, f! - t!];
  }
  // A stair told by where it goes through the wall: steps from its room on, all the way of it.
  private static flight(l: PlanLeaving, paint: Painted): void {
    const at = this.bounds(l.mouth![0]!);
    if (l.goes === 'out') { this.dark(at, l.side, paint); } else { this.climb({ ...l, at }, paint, true); }
  }
  // A stair in a floor, or between two walls (walled): down through it, or up off it.
  private static climb({ at, side, goes, lit }: PlanLeaving, { on, lies, floor }: Painted, walled: boolean): void {
    const shape = new StairShape(at, side, goes === 'up' ? 'up' : 'down');
    if (this.past(at, shape.rise, on)) { return; }
    if (goes !== 'up') { new StairCut(lies, shape, { floor, lit, walled }).paint(); return; }
    const up = new StairUp(on, lies, shape, floor);
    if (walled) { up.walled(); } else { up.paint(); }
  }
  // Whether nothing of a stair, or of its shade, comes on to the part of a floor that is painted now.
  private static past([x, y, w, h]: Box, rise: number, { wide, tall, from: { unit, left, top } }: Brush): boolean {
    const off = 1 + rise * 1.5;
    return x + w + off < left || x - off > left + wide / unit || y + h + off < top || y - off > top + tall / unit;
  }
  private static edged(l: PlanLeaving, paint: Painted): void {
    if (l.goes === 'out') { this.dark(l.at, l.side, paint); } else { this.climb(l, paint, true); }
  }
  // A floor that runs on into the dark.
  private static dark(at: Box, side: Side, { lies, floor }: Painted): void {
    const long = side % 2 ? at[3] : at[2], n = Math.max(3, Math.round(long * 3));
    for (let i = 0; i < n; i++) {
      const colour = this.toned(floor, 0.95 - 0.88 * (i + 0.5) / n);
      lies.box(this.step(at, side, [i * long / n, long / n]), { colour }, 0);
    }
  }
  // So much of a stair, so far up it.
  private static step([x, y, w, h]: Box, side: Side, [from, deep]: Point): Box {
    return side === 0 ? [x + from, y, deep, h] : side === 1 ? [x, y + from, w, deep]
      : side === 2 ? [x + w - from - deep, y, deep, h] : [x, y + h - from - deep, w, deep];
  }
  // A shaft with a stone rim, its far side lit, and the ladder in it.
  private static hole({ at: [x, y] }: PlanLeaving, on: Brush, floor: Colour): void {
    on.box([x + 0.04, y + 0.04, 0.92, 0.92], { colour: this.toned(floor, 1.22) }, 0.05);
    on.box([x + 0.15, y + 0.15, 0.7, 0.7], { colour: [9, 9, 10] }, 0.02);
    for (let i = 0; i < 4; i++) { on.box([x + 0.15, y + 0.15 + i * 0.08, 0.7, 0.085],
      { colour: this.toned(floor, 0.62 - 0.15 * i) }, 0); }
    for (const q of [0.34, 0.62]) { on.line([[x + q, y + 0.08], [x + q, y + 0.84]], 0.055, { colour: [132, 95, 60] }); }
    for (const q of [0.2, 0.36, 0.52, 0.68]) { on.line([[x + 0.34, y + q], [x + 0.62, y + q]], 0.045,
      { colour: this.toned([132, 95, 60], 1.1 - q) }); }
  }
}
