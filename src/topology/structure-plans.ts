import { Ground, PlanWalls, type Box, type FixtureKind, type FloorPlan, type PlanDoor, type PlanFixture,
  type PlanLeaving, type PlanRoom, type PlanWay, type Point, type Side, type StructureRoom, type StructureThing,
  type StructureWay } from 'kyr-cartographer';
import type { Raised } from './structures';

// A floor of a building kept as a record, as the cartographer draws a floor: every room, door and way of it where the
// record has it, and by the world's names for them. Nothing is laid out here and nothing is worked out but by squares:
// a room's are those whose middles are within its line, and a way's go from the one room to the other through where the
// record says it opens.
export class StructurePlans {
  // What the cartographer has no drawing of yet is drawn as the nearest thing it has.
  private static readonly near: Partial<Record<StructureThing, FixtureKind>> = { piano: 'table', billiard: 'table',
    sofa: 'bench', greatbed: 'bed' };
  private static readonly undrawn: ReadonlySet<StructureThing> = new Set<StructureThing>(['tree', 'cypress', 'plant']);
  private readonly ground: Ground;
  private readonly rooms = new Map<string, PlanRoom>();
  private readonly on = new Map<number, string>();
  private constructor(private readonly raised: Raised, private readonly floor: number) {
    const { record } = raised, [width, height] = record.size;
    this.ground = new Ground(width, height);
    for (const r of record.rooms.filter(r => (r.floor ?? 0) === floor)) {
      const room = this.room(r);
      this.rooms.set(r.id, room);
      for (const s of room.squares) { this.on.set(s, r.id); }
    }
  }
  static of(raised: Raised, floor = 0): FloorPlan { return new StructurePlans(raised, floor).plan(); }
  private plan(): FloorPlan {
    const { raised: { record }, ground } = this, [width, height] = record.size;
    const joined = record.ways.filter(w => this.rooms.has(w.a) && w.b !== undefined && this.rooms.has(w.b));
    const ways = joined.map(w => this.way(w)), rooms = [...this.rooms.values()];
    const open = new Set([...rooms, ...ways].flatMap(x => x.squares));
    return { width, height, made: record.made, rooms, ways, doors: joined.flatMap((w, i) => this.door(w, ways[i]!)),
      leaving: record.ways.filter(w => !joined.includes(w)).flatMap(w => this.leaving(w)),
      fixtures: record.fixtures.flatMap(f => f.room === undefined || !this.rooms.has(f.room)
        || StructurePlans.undrawn.has(f.kind) ? [] : [this.fixture(f, f.room)]),
      floor: Array.from({ length: ground.width * ground.height }, (_, s) => open.has(s) ? 'whole' : ''), from: [0, 0] };
  }
  private room({ id, was, use = was, outline }: StructureRoom): PlanRoom {
    const [left, right, top, bottom] = StructurePlans.reach(outline), [x, y] = [Math.floor(left), Math.floor(top)];
    const at: Box = [x, y, Math.ceil(right) - x, Math.ceil(bottom) - y];
    const square = outline.length === 4
      && outline.every(p => [x, x + at[2]].includes(p[0]) && [y, y + at[3]].includes(p[1]));
    return { id: this.raised.rooms.get(id)!, use: use === 'garden' || use === 'rest' ? 'plain' : use, at, head: 3,
      shape: square ? 'square' : 'cut', outline: [...outline],
      squares: this.ground.squares(at).filter(s => PlanWalls.holds(outline, ...this.middle(s))) };
  }
  // How far a line goes: its left, right, top and bottom.
  private static reach(line: readonly Point[]): [number, number, number, number] {
    return line.reduce<[number, number, number, number]>(([l, r, t, b], [x, y]) => [Math.min(l, x), Math.max(r, x),
      Math.min(t, y), Math.max(b, y)], [Infinity, -Infinity, Infinity, -Infinity]);
  }
  private middle(s: number): [number, number] { return [this.ground.x(s) + 0.5, this.ground.y(s) + 0.5]; }
  // The squares a stretch of a way is over any part of, and how far each one's middle is from the middle of it.
  private over(stretch: readonly Point[]): Map<number, number> {
    const [l, r, t, b] = StructurePlans.reach(stretch);
    const out = new Map<number, number>();
    for (let y = Math.floor(t); y < Math.min(b, this.ground.height); y++) {
      for (let x = Math.floor(l); x < Math.min(r, this.ground.width); x++) {
        out.set(this.ground.square(x, y), Math.hypot(x + 0.5 - (l + r) / 2, y + 0.5 - (t + b) / 2));
      }
    }
    return out;
  }
  // The shortest way from the one room to the other through the squares it opens over, down the middle of its mouth.
  private way({ id, a, b, kind, mouth }: StructureWay): PlanWay {
    const { ground, on } = this, open = new Map(mouth.flatMap(stretch => [...this.over(stretch)]));
    const begins = [...open.keys()].filter(s => on.get(s) === a).sort((p, q) => open.get(p)! - open.get(q)!);
    const from = new Map<number, number>(begins.map(s => [s, -1])), reached = [...begins];
    let end: number | undefined;
    for (const s of reached) {
      if (on.get(s) === b) { end = s; break; }
      for (const n of Ground.sides.map(side => ground.next(s, side))) {
        if (!open.has(n) || from.has(n) || ![undefined, b].includes(on.get(n))) { continue; }
        from.set(n, s); reached.push(n);
      }
    }
    const { rooms, ways } = this.raised, squares: number[] = [];
    if (end === undefined) { throw new Error(`${this.raised.record.id}: ${id} does not open from ${a} to ${b}`); }
    for (let s = end; s !== -1; s = from.get(s)!) { squares.unshift(s); }
    return { id: ways.get(id)!, a: rooms.get(a)!, b: rooms.get(b!)!, kind, squares, over: [] };
  }
  // A door stands where its way comes out of the wall, into the second of its rooms; and is drawn shut as it is found.
  private door({ kind, state }: StructureWay, { id, squares }: PlanWay): PlanDoor[] {
    if (kind !== 'door' && kind !== 'gate' && kind !== 'arch') { return []; }
    const [square, into] = squares.slice(-2) as [number, number];
    return [{ way: id, kind, square, side: this.ground.side(square, into),
      ...state === 'locked' || state === 'barred' || state === 'hidden' ? { shut: state } : {} }];
  }
  // A way out of the building, or to another floor of it, from the room of this floor that it is in.
  private leaving({ id, a, b, mouth }: StructureWay): PlanLeaving[] {
    const { ground, on, raised } = this, here = this.rooms.has(a) ? a : b;
    const room = here === undefined ? undefined : this.rooms.get(here);
    if (!room) { return []; }
    const open = this.over(here === a ? mouth[0]! : mouth.at(-1)!), there = here === a ? b : a;
    const level = there === undefined ? this.floor : raised.record.rooms.find(r => r.id === there)?.floor ?? 0;
    const outs = [...open].sort((p, q) => p[1] - q[1]).flatMap(([s]) => on.get(s) !== here ? [] : Ground.sides
      .flatMap(side => { const n = ground.next(s, side); return open.has(n) && !on.has(n) ? [{ n, side }] : []; }));
    const out = outs[0];
    if (!out) { throw new Error(`${raised.record.id}: ${id} does not open out of ${here}`); }
    return [{ id: raised.ways.get(id)!, room: room.id, at: [ground.x(out.n), ground.y(out.n), 1, 1],
      side: out.side as Side, ...level === this.floor ? { goes: 'out', by: 'passage' } : { goes: level > this.floor ? 'up' : 'down',
        by: 'stair' } }];
  }
  private fixture({ id, kind, at, facing }: Raised['record']['fixtures'][number], room: string): PlanFixture {
    return { kind: StructurePlans.near[kind] ?? kind as FixtureKind, room: this.rooms.get(room)!.id, at, facing,
      ...id === undefined ? {} : { of: id } };
  }
}
