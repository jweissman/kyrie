import { Ground } from '../ground';
import type { Box, Point } from '../plan-types';
import { StructurePlan } from '../structure-plan';
import type { Structure } from '../structure-types';
import { StandGraph } from './stand-graph';
import { Stander } from './stander';
import type { AskedStandRoom, StandAsked, StoodFloor, StoodStair } from './stood-asked';
import { StoodFurnished } from './stood-furnished';
import { StoodGreen } from './stood-green';
import { StoodLines } from './stood-lines';
import { StoodRooms } from './stood-rooms';
import { StoodWays } from './stood-ways';

interface Level { floor: number; stood: StoodFloor; rooms: StoodRooms }

// A place stood up from its rooms and what joins them, and told as a record (DR-665): what is come in by at the foot of
// the page, each room where it stands, its ways, what lies on its floors and what stands on them, and what grows about
// it. A floor under the ground stands about the stair that comes down to it.
export class StructureStood {
  private readonly rooms: ReadonlyMap<string, AskedStandRoom>;
  private readonly levels: Level[] = [];
  private readonly stairs: StoodStair[] = [];
  private constructor(private readonly asked: StandAsked) {
    this.rooms = new Map(asked.rooms.map(r => [r.id, r]));
  }
  // The record of it; none, where no try of so many could make every way there is.
  static of(asked: StandAsked): Structure | undefined {
    const whole = new StructureStood(asked);
    if (!whole.stand(0) || !whole.beyond()) { return undefined; }
    const lost = asked.rooms.find(r => !whole.levels.some(l => l.stood.at.has(r.id)));
    if (lost) { throw new Error(`There is no way to ${lost.id}`); }
    whole.out();
    return whole.record();
  }
  private level(id: string): number { return this.rooms.get(id)!.floor ?? 0; }
  private stand(floor: number, root?: { id: string; at: Box }): boolean {
    const { asked: { rooms, ways, seed, tries = 40 } } = this, near = this.together(root?.id ?? rooms[0]!.id);
    const own = rooms.filter(r => near.has(r.id));
    if (root) { own.sort((p, q) => +(q.id === root.id) - +(p.id === root.id)); }
    const graph = new StandGraph(own, ways.filter(w => near.has(w.a) && near.has(w.b)));
    const stood = Stander.of(graph, seed, { tries, ...root && { root: root.at } });
    if (!stood || stood.undone.length) { return false; }
    this.levels.push({ floor, stood, rooms: new StoodRooms(this.rooms, stood) });
    return true;
  }
  // The rooms on one floor that are come to from one of them without a stair.
  private together(first: string): ReadonlySet<string> {
    const out = new Set([first]);
    for (const id of out) {
      for (const { a, b } of this.asked.ways) {
        const to = a === id ? b : b === id ? a : id;
        if (this.level(to) === this.level(id)) { out.add(to); }
      }
    }
    return out;
  }
  // Every stair up or down from what stands, and what it comes to.
  private beyond(): boolean {
    for (const { stood, rooms } of this.levels) {
      for (const way of this.asked.ways) {
        const [a, b] = this.level(way.a) > this.level(way.b) ? [way.a, way.b] : [way.b, way.a];
        const under = stood.at.has(a), own = under ? a : b, next = under ? b : a;
        const there = this.levels.some(l => l.stood.at.has(next));
        if (this.level(a) === this.level(b) || !stood.at.has(own) || there) { continue; }
        const stair = rooms.stair(own, 3), size = this.rooms.get(next)!.size;
        const go = under ? stair : { at: stair.at, down: Ground.back(stair.down) };
        this.stairs.push({ way: { ...way, a, b }, ...go });
        const at = under ? StructureStood.under(stair, size) : StructureStood.over(stood.at.get(own)!, size, stair.at);
        if (!this.stand(this.level(next), { id: next, at })) { return false; }
      }
    }
    return true;
  }
  // Every way down out of it all, in the floor of its room.
  private out(): void {
    for (const way of this.asked.outs ?? []) {
      const own = this.levels.find(l => l.stood.at.has(way.a))!;
      this.stairs.push({ way, ...own.rooms.hatch(way.a, this.stairs) });
    }
  }
  // The room under a stair goes on the way the stair comes down.
  private static under({ at: [x, y, w, h], down: d }: Pick<StoodStair, 'at' | 'down'>, [long, wide]: Point): Box {
    const off = Math.floor((wide - (d % 2 ? w : h)) / 2);
    return d === 0 ? [x - 1, y - off, long, wide] : d === 1 ? [x - off, y - 1, wide, long]
      : d === 2 ? [x + w + 1 - long, y - off, long, wide] : [x - off, y + h + 1 - long, wide, long];
  }
  // The room at the top of one stands over the room it goes up from, and has the whole of the stair in its floor.
  private static over([x, y, w, h]: Box, [long, wide]: Point, [sx, sy, sw, sh]: Box): Box {
    const [u, v] = w >= h ? [long, wide] : [wide, long];
    return [this.about(x + ((w - u) >> 1), u, [sx, sw]), this.about(y + ((h - v) >> 1), v, [sy, sh]), u, v];
  }
  // As near to where it is as may be, for what is so long to go over a stretch.
  private static about(from: number, long: number, [at, by]: Point): number {
    return long < by ? from : Math.max(at + by - long, Math.min(at, from));
  }
  // The same told from a corner a little way off it all.
  private frame(): { from: Point; size: Point } {
    const squares = this.levels.flatMap(({ stood: { at, lanes, yards } }) => [...[...at.values()].map(([x, y, w, h]) =>
      [x, y, x + w, y + h] as const), ...[...lanes, ...yards].flatMap(l =>
      l.squares.map(([x, y]) => [x, y, x + 1, y + 1] as const))]);
    const [l, t, r, f] = squares.reduce(([a, b, c, d], [x, y, u, v]) => [Math.min(a, x), Math.min(b, y), Math.max(c, u),
      Math.max(d, v)], [Infinity, Infinity, -Infinity, -Infinity] as readonly [number, number, number, number]);
    return { from: [l - 3, t - 3], size: [r - l + 6, f - t + 8] };
  }
  private static moved({ at, lanes, yards }: StoodFloor, [dx, dy]: Point): StoodFloor {
    return { at: new Map([...at].map(([id, [x, y, w, h]]) => [id, [x - dx, y - dy, w, h]])),
      lanes: lanes.map(l => ({ ...l, squares: l.squares.map(([x, y]): Point => [x - dx, y - dy]) })),
      yards: yards.map(q => ({ ...q, squares: q.squares.map(([x, y]): Point => [x - dx, y - dy]) })) };
  }
  // The ground that a bridge goes over is a ditch, with water in it.
  private lies(by: readonly string[]): 'water' | 'grass' {
    return by.map(id => this.rooms.get(id)!).some(r => r.open && r.walk) ? 'water' : 'grass';
  }
  private record(): Structure {
    const { asked: { id, kind, principle, land, theme, rooms: all, ways: asked, gate }, rooms } = this;
    const { wall = 1.05, thick = 0.5, foot = 1.5 } = this.asked;
    const { from, size } = this.frame();
    const levels = this.levels.map(({ floor, stood }): Level => {
      const moved = StructureStood.moved(stood, from);
      return { floor, stood: moved, rooms: new StoodRooms(rooms, moved) };
    });
    const stairs = this.stairs.map((s): StoodStair => ({ ...s,
      at: [s.at[0] - from[0], s.at[1] - from[1], s.at[2], s.at[3]] }));
    const ways = new StoodWays(rooms, new Map(asked.map(w => [w.id, w]))), ground = levels[0]!;
    const { stood: { yards, at } } = ground, first = all[0]!.id;
    const own = new Map(levels.flatMap(level => [...level.stood.at.keys()].map(k => [k, level] as const)));
    const record: Structure = { id, kind, principle, land, theme, made: 'built', size, wall, thick, foot,
      rooms: all.map(({ id: k, name, alike, was, finish, floor, hanging, glazing }) => ({
        id: k, name, ...alike && { alike }, was, ...hanging && { hanging }, ...glazing && { glazing },
        ...finish && { finish }, ...floor && { floor }, outline: own.get(k)!.rooms.outline(k) })),
      ways: [StoodWays.gate(gate, first, at.get(first)!),
        ...levels.flatMap(l => l.stood.lanes.map(q => ways.of(q))), ...stairs.map(s => StoodWays.stair(s))],
      marks: [...yards.map(y => ({ at: StoodLines.about(y.squares), lies: this.lies(y.by) })),
        ...[...at.keys()].flatMap(k => ground.rooms.marks(k, stairs.find(s => s.way.a === k)))],
      ...yards.length && { yards: yards.map(y => ({ outline: StoodLines.about(y.squares), by: y.by })) },
      fixtures: [] };
    const [x, y, w, h] = at.get(first)!;
    const furnished = levels.map(({ floor, rooms: stand }) =>
      StoodFurnished.of(record, floor, { asked: rooms, stand, stairs }));
    return { ...record, marks: [...record.marks, ...furnished.flatMap(l => l.marks)],
      fixtures: [...furnished.flatMap(l => l.fixtures),
      ...yards.filter(y => this.lies(y.by) === 'grass').flatMap(yard => StoodGreen.yard(yard.squares, id, record.land)),
      ...StoodGreen.land(StructurePlan.of(record), id, [x + w / 2, y + h])] };
  }
}
