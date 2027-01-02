import { Traces } from './traces';
import { Chance } from './chance';
import { Ground } from './ground';
import type { Box, FloorPlan, Lying, PlanDoor, PlanFixture, PlanLeaving, PlanRoom, PlanWay, Point,
  Side } from './plan-types';
import { PlanKnown } from './plan-known';
import { PlanWalls } from './plan-walls';
import { RoomCut } from './room-cut';
import { StructureWindows } from './structure-windows';
import type { Structure, StructureFixture, StructureRoom, StructureWay } from './structure-types';

type Names = ReadonlyMap<string, string>;
// floor: which of its floors, the ground where it is not said. rooms, ways: what whoever asks calls each of them.
// whole: with every way that has fallen as it was before, for whoever knows what has become of each since (PlanKnown).
export interface StructureAsked { floor?: number; rooms?: Names; ways?: Names; whole?: boolean }

interface Reached { line: readonly Point[]; reach: readonly [left: number, top: number, right: number, foot: number] }
// A floor of a building kept as a record, as a plan (DR-665): every room, door and way of it where the record has it,
// and drawn by the record's own lines (PlanShapes). Nothing is laid out here and nothing is worked out but by squares:
// a room's are those whose middles are within its line, and a way's go from the one room to the other through where
// the record says it opens.
export class StructurePlan {
  private static readonly wear = new Chance('wear');
  private readonly ground: Ground;
  private readonly rooms = new Map<string, PlanRoom>();
  private readonly on = new Map<number, string>();
  private constructor(private readonly record: Structure, private readonly floor: number,
    private readonly names: Pick<StructureAsked, 'rooms' | 'ways'>) {
    this.ground = new Ground(...record.size);
    for (const r of record.rooms.filter(r => (r.floor ?? 0) === floor)) {
      const room = this.room(r);
      this.rooms.set(r.id, room);
      for (const s of room.squares) { this.on.set(s, r.id); }
    }
  }
  static of(record: Structure, { floor = 0, whole = false, ...names }: StructureAsked = {}): FloorPlan {
    const of = new StructurePlan(record, floor, names), plan = of.plan();
    const stopped = new Set(record.ways.filter(w => w.state === 'fallen').map(w => of.known(w.id)));
    return whole || !stopped.size ? plan : PlanKnown.of(plan, { rooms: new Set(plan.rooms.map(r => r.id)),
      ways: new Set(plan.ways.map(w => w.id)),
        leaving: new Set(plan.leaving.map(l => l.id).filter(id => !stopped.has(id))), stopped });
  }
  private plan(): FloorPlan {
    const { record, ground: { width, height } } = this,
      { theme, land, wall, thick, foot, piers, monoliths, trees, spans, tiers, worn, marks, breaches, yards,
        views } = record;
    const town = record.storeys !== undefined && !!record.masses?.length;
    const aloft = town || (this.floor > 0 && record.storeys !== undefined);
    const joined = record.ways.filter(w => this.rooms.has(w.a) && w.b !== undefined && this.rooms.has(w.b));
    const panes = StructureWindows.of(record, this.floor);
    const hangings = StructureWindows.hangings(record, this.floor, panes)
      .map(h => ({ ...h, room: this.called(h.room) }));
    const windows = panes.map(w => ({ ...w, room: this.called(w.room) }));
    const ways = joined.map(w => this.way(w)), rooms = [...this.rooms.values()];
    return { width, height, made: record.made, rooms, ways, doors: joined.flatMap((w, i) => this.door(w, ways[i]!)),
      leaving: record.ways.filter(w => !joined.includes(w)).flatMap(w => this.leaving(w)),
      fixtures: record.fixtures.flatMap(f => this.fixture(f)), floor: this.lying(rooms, ways),
      from: record.from ?? [0, 0],
      shapes: { ...record.from && { framed: true as const }, theme, land: this.floor < 0 || aloft ? 'under' : land,
        ...aloft && { aloft }, ...town && { town },
        marks: marks.filter(m => (m.floor ?? 0) === this.floor), ...wall !== undefined && { wall },
        ...thick !== undefined && { thick },
        ...foot !== undefined && { foot }, ...piers !== undefined && { piers }, ...monoliths && { monoliths },
        ...!this.floor && { ...trees && { trees }, ...views && { views } }, ...this.carried(spans), ...this.skies(),
        ...worn !== undefined && { worn },
        ...windows.length && { windows }, ...hangings.length && { hangings },
        ...!this.floor && { ...tiers && { tiers }, ...breaches && { breaches },
          ...yards && { yards: yards.map(y => ({ ...y, by: y.by.map(id => this.called(id)) })) } } } };
  }
  // The stone over a floor is that which carries the next.
  private carried(spans: Structure['spans'] = []): Pick<Structure, 'spans'> {
    const own = spans.filter(({ floor = 1 }) => floor === this.floor + 1);
    return own.length ? { spans: own } : {};
  }
  private skies(): { sky?: readonly (readonly Point[])[] } {
    const sky = this.record.rooms.filter(r => r.sky && this.rooms.has(r.id)).map(r => r.outline);
    return sky.length ? { sky } : {};
  }
  private called(id: string): string { return this.names.rooms?.get(id) ?? id; }
  private known(id: string): string { return this.names.ways?.get(id) ?? id; }
  private room({ id, was, use = was, outline, hole, piers, wells, finish, wall }: StructureRoom): PlanRoom {
    const [left, top, right, foot] = StructurePlan.reach(outline), [x, y] = [Math.floor(left), Math.floor(top)];
    const at: Box = [x, y, Math.ceil(right) - x, Math.ceil(foot) - y];
    const cut = { outline, ...hole && { hole }, ...piers && { piers }, ...wells && { wells } };
    const square = outline.length === 4 && !hole && !piers && !wells
      && outline.every(p => [x, x + at[2]].includes(p[0]) && [y, y + at[3]].includes(p[1]));
    const floor = StructurePlan.reached([outline]), off = StructurePlan.reached(RoomCut.of(cut));
    return { id: this.called(id), use: use === 'garden' || use === 'rest' ? 'plain' : use, at, head: 3,
      shape: square ? 'square' : 'cut', outline: [...outline], ...hole && { hole }, ...piers && { piers }, ...wells
        && { wells },
      ...finish && { finish }, ...wall !== undefined && { wall },
      squares: this.ground.squares(at).map(s => [s, ...this.middle(s)] as const).filter(([, i, j]) =>
        StructurePlan.within(floor, i, j) && !StructurePlan.within(off, i, j)).map(([s]) => s) };
  }
  // Whether a point is in any of some lines: each is asked no further where the point is past all of it.
  private static within(lines: readonly Reached[], x: number, y: number): boolean {
    return lines.some(({ line, reach: [l, t, r, b] }) => x >= l && x <= r && y >= t && y <= b
      && PlanWalls.holds(line, x, y));
  }
  private static reached(lines: readonly (readonly Point[])[]): Reached[] {
    return lines.map(line => ({ line, reach: this.reach(line) }));
  }
  // How far a line goes: its left, top, right and foot.
  private static reach(line: readonly Point[]): [number, number, number, number] {
    return line.reduce<[number, number, number, number]>(([l, t, r, b], [x, y]) => [Math.min(l, x), Math.min(t, y),
      Math.max(r, x), Math.max(b, y)], [Infinity, Infinity, -Infinity, -Infinity]);
  }
  private middle(s: number): [number, number] { return [this.ground.x(s) + 0.5, this.ground.y(s) + 0.5]; }
  // How the floor lies: as whole as the building is, and worn along the ways through it.
  private lying(rooms: readonly PlanRoom[], ways: readonly PlanWay[]): Lying[] {
    const { ground, record: { worn = 0, marks, from: [ox, oy] = [0, 0] } } = this, out = new Array<Lying>(ground.width * ground.height).fill('');
    const laid = StructurePlan.reached(marks
      .filter(m => !m.line && !Traces.has(m.lies) && (m.floor ?? 0) === this.floor).map(m => m.at));
    const { wear } = StructurePlan;
    for (const s of [...rooms, ...ways].flatMap(r => r.squares)) {
      const [x, y] = this.middle(s), low = wear.field(x - ox, y - oy, { across: 3.5, which: 1 });
      const own = wear.at(x - ox, y - oy, 2);
      // What has been laid over the flags is not seen to be broken with them.
      const over = StructurePlan.within(laid, x, y);
      out[s] = !over && low < 0.05 + worn * 0.5 && own < worn * 1.4 ? 'missing' : own > 0.86 ? 'cracked'
        : own < 0.2 ? 'worn' : 'whole';
    }
    return out;
  }
  // The squares a stretch of a way is over any part of, and how far each one's middle is from the middle of it.
  private over(stretch: readonly Point[]): Map<number, number> {
    const [l, t, r, b] = StructurePlan.reach(stretch), out = new Map<number, number>();
    for (let y = Math.max(0, Math.floor(t)); y < Math.min(b, this.ground.height); y++) {
      for (let x = Math.max(0, Math.floor(l)); x < Math.min(r, this.ground.width); x++) {
        const parts = [0.04, 0.27, 0.5, 0.73, 0.96];
        if (parts.some(u => parts.some(v => PlanWalls.holds(stretch, x + u, y + v)))) {
          out.set(this.ground.square(x, y), Math.hypot(x + 0.5 - (l + r) / 2, y + 0.5 - (t + b) / 2));
        }
      }
    }
    return out;
  }
  // The shortest way from the one room to the other through the squares it opens over, down the middle of its mouth.
  private way({ id, a, b, kind, mouth }: StructureWay): PlanWay {
    const { ground, on } = this, open = new Map(mouth.flatMap(stretch => [...this.over(stretch)]));
    // One that comes into a room aslant may be over no square that is that room's: then it goes on to the next to it.
    for (const [room, stretch] of [[a, mouth[0]!], [b, mouth.at(-1)!]] as const) {
      const ends = [...this.over(stretch)];
      if (ends.some(([s]) => on.get(s) === room)) { continue; }
      for (const [s, far] of ends) {
        for (const n of Ground.sides.map(side => ground.next(s, side))) {
          if (on.get(n) === room && !open.has(n)) { open.set(n, far + 1); }
        }
      }
    }
    const squares = this.shortest(open, a, b!);
    if (!squares) { throw new Error(`${this.record.id}: ${id} does not open from ${a} to ${b}`); }
    return { id: this.known(id), a: this.called(a), b: this.called(b!), kind, squares, over: [], mouth };
  }
  private shortest(open: ReadonlyMap<number, number>, a: string, b: string): number[] | undefined {
    const { ground, on } = this;
    const begins = [...open.keys()].filter(s => on.get(s) === a).sort((p, q) => open.get(p)! - open.get(q)!);
    const from = new Map<number, number>(begins.map(s => [s, -1])), reached = [...begins];
    for (const s of reached) {
      if (on.get(s) === b) {
        const squares: number[] = [];
        for (let at = s; at !== -1; at = from.get(at)!) { squares.unshift(at); }
        return squares;
      }
      for (const n of Ground.sides.map(side => ground.next(s, side))) {
        if (!open.has(n) || from.has(n) || ![undefined, b].includes(on.get(n))) { continue; }
        from.set(n, s); reached.push(n);
      }
    }
    return undefined;
  }
  // A door stands where its way comes out of the wall, into the second of its rooms; and is drawn shut as it is found.
  private door({ kind, state }: StructureWay, { id, squares }: PlanWay): PlanDoor[] {
    if (!StructurePlan.hangs(kind)) { return []; }
    const [square, into] = squares.slice(-2) as [number, number];
    return [{ way: id, kind, square, side: this.ground.side(square, into),
      ...state && state !== 'fallen' ? { shut: state } : {} }];
  }
  private static hangs(kind: StructureWay['kind']): kind is PlanDoor['kind'] {
    return kind === 'door' || kind === 'gate' || kind === 'arch';
  }
  // A way out of the building, or to another floor of it, from the room of this floor that it is in.
  private leaving(way: StructureWay): PlanLeaving[] {
    const { id, a, b, kind, mouth, state, down, dark } = way, { ground, on, record } = this;
    const here = this.rooms.has(a) ? a : b, room = here === undefined ? undefined : this.rooms.get(here);
    if (!room) { return []; }
    const own = here === a ? mouth[0]! : mouth.at(-1)!, open = this.over(own), there = here === a ? b : a;
    const level = there === undefined ? this.floor : record.rooms.find(r => r.id === there)?.floor ?? 0;
    if (down !== undefined) { return [this.stairs(way, room.id, level > this.floor, down)]; }
    const out = [...open].sort((p, q) => p[1] - q[1]).flatMap(([s]) => on.get(s) !== here ? [] : Ground.sides
      .flatMap(side => { const n = ground.next(s, side); return open.has(n) && !on.has(n) ? [{ n, side }] : []; }))[0];
    if (!out) { throw new Error(`${record.id}: ${id} does not open out of ${here}`); }
    return [{ id: this.known(id), room: room.id, at: [ground.x(out.n), ground.y(out.n), 1, 1], side: out.side as Side,
      mouth: [own], ...dark && { dark }, ...StructurePlan.hangs(kind) && { door: kind },
      ...state && state !== 'hidden' && { shut: state === 'locked' ? state : 'barred' },
      ...level === this.floor ? { goes: 'out', by: 'passage' }
        : { goes: level > this.floor ? 'up' : 'down', by: 'stair' } }];
  }
  // A stair in the floor of a room, down out of it or up into it.
  private stairs({ id, mouth, state, lit }: StructureWay, room: string, up: boolean, down: Side): PlanLeaving {
    const line = mouth[up ? mouth.length - 1 : 0]!, [x, y, r, f] = StructurePlan.reach(line);
    return { id: this.known(id), room, at: [x, y, r - x, f - y], side: up ? Ground.back(down) : down, inside: true,
      goes: up ? 'up' : 'down', by: 'stair', mouth: [line], ...lit && !up && { lit },
      ...state && state !== 'hidden' && { shut: state === 'locked' ? state : 'barred' } };
  }
  private fixture({ id, kind, room, at, facing, cut, prop, laid, high }: StructureFixture): PlanFixture[] {
    const of = room === undefined ? undefined : this.rooms.get(room);
    if (!of && (room !== undefined || this.floor)) { return []; }
    return [{ kind, at, facing, ...prop && { prop }, ...of && { room: of.id }, ...id !== undefined && { of: id },
      ...cut && { cut }, ...laid && { laid }, ...high !== undefined && { high } }];
  }
}
