import type { Box, FloorPlan, PlanRoom, PlanWay, Point } from '../plan-types';
import { InkGround } from './ink-ground';
import { InkPath } from './ink-path';

// A name laid on a drawing: its lines, the middle of the first of them, and how tall they are, all in the drawing's
// units. inside: on its own floor.
export interface InkName { id: string; lines: string[]; at: Point; size: number; inside?: true }
// What several places alike are each called, and all of them together ("the cell", "the cells").
export interface InkAlike { one: string; many: string }
// names: what each place is called, by its id, and those of the places that ways go on to. here: where the company is.
// first: which places are named before the rest. alike: which of them are of a kind, by the id. own: those of a kind
// that are named by themselves all the same. north: where the mark that says which way is north would stand; it is laid
// before any name, at the nearest place to that clear of the walls.
export interface InkWanted { names: Readonly<Record<string, string>>; frame: Box; size: number; here?: string;
  first?: ReadonlySet<string>; alike?: Readonly<Record<string, InkAlike>>; own?: ReadonlySet<string>; north?: Box }
export interface InkLaid { names: InkName[]; north?: Point }
// One name to be written: of a place; or of a kind, at the first of so many that stand together where it can be.
interface Named { id: string; of: readonly { name: string; rooms: readonly [PlanRoom, ...PlanRoom[]] }[] }

// Where the names go: outside the wall beside their own place, clear of every room, yard, stair and other name, and
// nearer to it than to any other; and where there is no room for one there, on its own floor, if it can stand on that
// and nothing else. One that has neither is left off until the company is there. Of those that are alike, one name is
// written, for the most of them that stand together.
export class InkNames {
  // How many squares each of several alike has, where their one name goes on the floor of the greatest and not outside
  // them all: courts, and not cells.
  private static readonly broad = 60;
  private readonly ground: InkGround;
  private readonly names: InkName[] = [];
  private constructor(private readonly plan: FloorPlan, private readonly wanted: InkWanted) {
    this.ground = new InkGround(plan, wanted.frame);
  }
  static of(plan: FloorPlan, wanted: InkWanted): InkLaid {
    const laid = new InkNames(plan, wanted), { here, first, north } = wanted;
    const mark = north && laid.ground.north(north), called = laid.called();
    for (const named of called.filter(n => n.id === here)) { laid.room(named); }
    for (const named of called.filter(n => n.id !== here && first?.has(n.id) !== false)) { laid.room(named); }
    laid.ends(plan.ways.filter(w => InkNames.near(plan, w, wanted)));
    for (const named of called.filter(n => n.id !== here && first?.has(n.id) === false)) { laid.room(named); }
    laid.ends(plan.ways);
    return { names: laid.names, ...mark && { north: mark } };
  }
  // The place a way goes on to: whichever of its two is not drawn.
  static told(plan: FloorPlan, way: PlanWay): string { return plan.rooms.some(r => r.id === way.a) ? way.b : way.a; }
  // Whether a way out of the drawing is from the company's own place, or from a place named before the rest. Where any
  // other goes on to is named last, or it would stand beside a place with no name and be read as that one's.
  private static near(plan: FloorPlan, way: PlanWay, { here, first }: InkWanted): boolean {
    const from = InkNames.told(plan, way) === way.a ? way.b : way.a;
    return from === here || first?.has(from) !== false;
  }
  // What is to be written: each place's own name, and one for each kind.
  private called(): Named[] {
    const { names } = this.wanted, rooms = this.plan.rooms.filter(r => names[r.id]);
    const kinds = Map.groupBy(rooms.filter(r => this.kind(r)), r => this.kind(r)!.one);
    return [...rooms.filter(r => !this.kind(r)).map((r): Named =>
      ({ id: r.id, of: [{ name: names[r.id]!, rooms: [r] }] })),
      ...[...kinds.values()].map((all): Named => {
        const { one, many } = this.kind(all[0]!)!;
        return { id: all[0]!.id, of: InkGround.together(all).map(near =>
          ({ name: near.length > 1 ? many : one, rooms: near as [PlanRoom] })) };
      })];
  }
  private kind({ id }: PlanRoom): InkAlike | undefined {
    const { here, own, alike } = this.wanted;
    return id === here || own?.has(id) ? undefined : alike?.[id];
  }
  // Of a place that several ways go on to, the name is written once.
  private ends(ways: readonly PlanWay[]): void {
    const { plan, wanted: { names, size } } = this, { unit } = InkPath;
    for (const way of ways) {
      const told = way.open === undefined ? '' : InkNames.told(plan, way), square = way.squares.at(-1)!;
      if (names[told] && !this.names.some(n => n.id === told)) {
        this.beside(told, [square % plan.width * unit, Math.floor(square / plan.width) * unit, unit, unit],
          [InkGround.broken(names[told], size * 7, size)]);
      }
    }
  }
  private room({ id, of }: Named): void {
    const { here, size } = this.wanted;
    if (of.some(({ name, rooms }) => this.stands(name, rooms)) || id !== here) { return; }
    const own = this.middle(of[0]!.rooms[0]), [wide, tall] = InkGround.across(own.lines, size);
    this.write(own, [own.at[0] - wide / 2, own.at[1] - size * 0.82], [wide, tall]);
  }
  private stands(name: string, rooms: Named['of'][number]['rooms']): boolean {
    const { size } = this.wanted, box = InkGround.about(rooms), all = new Set(rooms.map(r => r.id));
    const ways = [Math.max(box[2] + 40, size * 8), size * 6].map(wide => InkGround.broken(name, wide, size));
    const broad = rooms.length > 1 && rooms.every(r => r.squares.length >= InkNames.broad);
    return (broad && this.floor(name, rooms)) || this.beside(rooms[0].id, box, ways, all) || this.floor(name, rooms);
  }
  // On the floor of the greatest of them that has room for it.
  private floor(name: string, rooms: readonly PlanRoom[]): boolean {
    return [...rooms].sort((a, b) => b.squares.length - a.squares.length).some(r => this.inside(r.id, name, r));
  }
  private beside(id: string, box: Box, ways: readonly string[][], own?: ReadonlySet<string>): boolean {
    const { size } = this.wanted;
    for (const lines of ways) {
      const [wide, tall] = InkGround.across(lines, size), free = this.ground.beside(box, [wide, tall], own);
      if (free) {
        this.write({ id, lines, size, at: [free[0] + wide / 2, free[1] + size * 0.82] }, free, [wide, tall]);
        return true;
      }
    }
    return false;
  }
  // On its own floor, in as few lines as will stand there.
  private inside(id: string, name: string, room: PlanRoom): boolean {
    const { size } = this.wanted, ways = [room.at[2] * InkPath.unit, size * 6, size * 3].map(wide =>
      InkGround.broken(name, wide, size)).sort((a, b) => a.length - b.length);
    for (const lines of ways) {
      const across = InkGround.across(lines, size), at = this.ground.inside(room, across);
      if (at) {
        this.write({ id, lines, size, at: [at[0] + across[0] / 2, at[1] + size * 0.82], inside: true }, at, across);
        return true;
      }
    }
    return false;
  }
  private write(name: InkName, [x, y]: Point, [wide, tall]: Point): void {
    this.ground.take([x, y, wide, tall]);
    this.names.push(name);
  }
  // In the middle of its place, whatever else is there.
  private middle({ id, at: [x, y, w, h] }: PlanRoom): InkName {
    const { size, names } = this.wanted, { unit } = InkPath;
    const lines = InkGround.broken(names[id]!, Math.max(w * unit, size * 7), size);
    const down = size * 0.32 - (lines.length - 1) * size * 0.52;
    return { id, lines, size, inside: true, at: [(x + w / 2) * unit, (y + h / 2) * unit + down] };
  }
}
