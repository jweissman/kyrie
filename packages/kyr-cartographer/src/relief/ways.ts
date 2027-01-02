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
    if (l.inside) {
      if (l.mouth) { this.well(l, { on, lies }, floor); } else { this.hole(l, lies, floor); }
      if (l.shut) { Doors.lid(l.at, on); }
      return;
    }
    if (!l.mouth) { this.stair(l, lies, floor); }
    else if (l.by !== 'passage') { this.flight(l, lies, floor); }
    else if (!l.door && l.dark) { this.off(l.mouth[0]!, [Ground.dx[l.side], Ground.dy[l.side]], [sheet, 2], lies); }
    else if (!l.door && plan.shapes?.land === 'under') { this.stair(l, lies, floor); }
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
  private static flight({ mouth, side, goes, lit }: PlanLeaving, on: Brush, floor: Colour): void {
    const [x, y, w, h] = this.bounds(mouth![0]!), n = Math.max(3, Math.round((side % 2 ? h : w) * 3));
    for (let i = 0; i < n; i++) {
      const far = (i + 0.5) / n, light = goes === 'up' ? 0.82 + 0.42 * far : 1 - 0.84 * far, long = side % 2 ? h : w;
      const colour = lit ? this.footlit(floor, light, far) : this.toned(floor, light);
      on.box(this.step([x, y, w, h], side, [i * long / n, long / n]), { colour }, 0);
      on.box(this.step([x, y, w, h], side, [goes === 'up' ? i * long / n : (i + 1) * long / n - 0.07, 0.07]),
        { colour: lit ? this.toned(colour, 0.5) : this.toned(floor, light * 0.5) }, 0);
    }
  }
  // A step down that is so light, so far down a stair with a fire at its foot: the last of them are warm with that.
  private static footlit(floor: Colour, light: number, far: number): Colour {
    const near = Math.max(0, (far - 0.45) / 0.55) ** 1.5, [r, g, b] = this.toned(floor, light);
    return [r + 92 * near, g + 56 * near, b + 24 * near];
  }
  // A stair in a floor: down through it, or up off it.
  private static well({ at, side, goes, lit }: PlanLeaving, { on, lies }: { on: Brush; lies: Brush }, floor: Colour): void {
    const shape = new StairShape(at, side);
    if (goes === 'up') { new StairUp(on, lies, shape, floor).paint(); } else { new StairCut(lies, shape, { floor, lit }).paint(); }
  }
  // Three steps to a square, going up into the light or down out of it; or a floor that runs on into the dark.
  private static stair({ at, side, goes, lit }: PlanLeaving, on: Brush, floor: Colour): void {
    const long = side % 2 ? at[3] : at[2], n = Math.max(3, Math.round(long * 3));
    for (let i = 0; i < n; i++) {
      const [far, a, b] = [(i + 0.5) / n, i * long / n, long / n];
      const light = goes === 'up' ? 0.82 + 0.42 * far : goes === 'down' ? 1 - 0.84 * far : 0.95 - 0.88 * far;
      const colour = lit ? this.footlit(floor, light, far) : this.toned(floor, light);
      on.box(this.step(at, side, [a, b]), { colour }, 0);
      if (goes === 'out') { continue; }
      const edge = goes === 'up' ? a : a + b - 0.07;
      on.box(this.step(at, side, [edge, 0.07]),
        { colour: lit ? this.toned(colour, 0.5) : this.toned(floor, light * 0.5) }, 0);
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
