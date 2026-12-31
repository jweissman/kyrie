import { Chance } from '../chance';
import { Furnisher } from '../furnisher';
import { Ground } from '../ground';
import type { Box, PlanRoom, Point } from '../plan-types';
import { Stage } from '../stage';
import { StructurePlan } from '../structure-plan';
import type { Structure, StructureFixture } from '../structure-types';
import { StandGraph } from './stand-graph';
import { Stander } from './stander';
import type { AskedStandRoom, StandAsked, StoodFloor, StoodStair } from './stood-asked';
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
    return whole.stand(0) && whole.below() ? whole.record() : undefined;
  }
  private level(id: string): number { return this.rooms.get(id)!.floor ?? 0; }
  private stand(floor: number, root?: { id: string; at: Box }): boolean {
    const { asked: { rooms, ways, seed, tries = 40 } } = this, own = rooms.filter(r => this.level(r.id) === floor);
    if (root) { own.sort((p, q) => +(q.id === root.id) - +(p.id === root.id)); }
    const graph = new StandGraph(own, ways.filter(w => [w.a, w.b].every(id => this.level(id) === floor)));
    const stood = Stander.of(graph, seed, { tries, ...root && { root: root.at } });
    if (!stood || stood.undone.length) { return false; }
    this.levels.push({ floor, stood, rooms: new StoodRooms(this.rooms, stood) });
    return true;
  }
  // Every stair down from what stands, and what it comes to.
  private below(): boolean {
    for (const { floor, stood, rooms } of this.levels) {
      for (const way of this.asked.ways) {
        const [a, b] = this.level(way.a) > this.level(way.b) ? [way.a, way.b] : [way.b, way.a];
        if (!stood.at.has(a) || this.level(b) >= floor) { continue; }
        const [long, wide] = this.rooms.get(b)!.size, stair = rooms.stair(a, 3), [x, y, w, h] = stair.at, d = stair.down;
        this.stairs.push({ way: { ...way, a, b }, ...stair });
        const off = Math.floor((wide - (d % 2 ? w : h)) / 2);
        // The room under it goes on the way the stair comes down.
        const at: Box = d === 0 ? [x - 1, y - off, long, wide] : d === 1 ? [x - off, y - 1, wide, long]
          : d === 2 ? [x + w + 1 - long, y - off, long, wide] : [x - off, y + h + 1 - long, wide, long];
        if (!this.stand(this.level(b), { id: b, at })) { return false; }
      }
    }
    return true;
  }
  // The same told from a corner a little way off it all.
  private frame(): { from: Point; size: Point } {
    const squares = this.levels.flatMap(({ stood: { at, lanes } }) => [...[...at.values()].map(([x, y, w, h]) =>
      [x, y, x + w, y + h] as const), ...lanes.flatMap(l => l.squares.map(([x, y]) => [x, y, x + 1, y + 1] as const))]);
    const [l, t, r, f] = squares.reduce(([a, b, c, d], [x, y, u, v]) => [Math.min(a, x), Math.min(b, y), Math.max(c, u),
      Math.max(d, v)], [Infinity, Infinity, -Infinity, -Infinity] as readonly [number, number, number, number]);
    return { from: [l - 3, t - 3], size: [r - l + 6, f - t + 8] };
  }
  private static moved({ at, lanes, yards }: StoodFloor, [dx, dy]: Point): StoodFloor {
    return { at: new Map([...at].map(([id, [x, y, w, h]]) => [id, [x - dx, y - dy, w, h]])),
      lanes: lanes.map(l => ({ ...l, squares: l.squares.map(([x, y]): Point => [x - dx, y - dy]) })),
      yards: yards.map(q => ({ ...q, squares: q.squares.map(([x, y]): Point => [x - dx, y - dy]) })) };
  }
  private record(): Structure {
    const { asked: { id, kind, principle, land, theme, rooms: all, ways: asked, gate }, rooms } = this, { from, size } = this.frame();
    const levels = this.levels.map(({ floor, stood }): Level => {
      const moved = StructureStood.moved(stood, from);
      return { floor, stood: moved, rooms: new StoodRooms(rooms, moved) };
    });
    const stairs = this.stairs.map((s): StoodStair => ({ ...s, at: [s.at[0] - from[0], s.at[1] - from[1], s.at[2], s.at[3]] }));
    const ways = new StoodWays(rooms, new Map(asked.map(w => [w.id, w]))), ground = levels[0]!, { yards } = ground.stood;
    const own = new Map(levels.flatMap(level => [...level.stood.at.keys()].map(k => [k, level] as const)));
    const record: Structure = { id, kind, principle, land, theme, made: 'built', size, wall: 1.05, thick: 0.5, foot: 1.5,
      rooms: all.map(({ id: k, name, was, finish, floor }) => ({ id: k, name, was, ...finish && { finish }, ...floor && { floor },
        outline: own.get(k)!.rooms.outline(k) })),
      ways: [StoodWays.gate(gate, all[0]!.id, ground.stood.at.get(all[0]!.id)!), ...levels.flatMap(l => l.stood.lanes.map(q => ways.of(q))),
        ...stairs.map(s => StoodWays.stair(s))],
      marks: [...yards.map(y => ({ at: StoodLines.about(y.squares), lies: 'grass' as const })),
        ...[...ground.stood.at.keys()].flatMap(k => ground.rooms.marks(k, stairs.find(s => s.way.a === k)))],
      ...yards.length && { yards: yards.map(y => ({ outline: StoodLines.about(y.squares), by: y.by })) }, fixtures: [] };
    return { ...record, fixtures: [...levels.flatMap(l => this.furnished(record, l, stairs)),
      ...yards.flatMap(y => StoodGreen.yard(y.squares, id)), ...StoodGreen.land(StructurePlan.of(record), id, this.door(ground.stood))] };
  }
  private door({ at }: StoodFloor): Point {
    const [x, y, w, h] = at.get(this.asked.rooms[0]!.id)!;
    return [x + w / 2, y + h];
  }
  // Whether a door comes in by the middle of the end a room is seen from.
  private static entered({ at: [x, y, w, h], head }: PlanRoom, doors: readonly number[], ground: Ground): boolean {
    return doors.some(s => {
      const i = ground.x(s) - x, j = ground.y(s) - y, off = head === 0 ? w - 1 - i : head === 1 ? h - 1 - j : head === 2 ? i : j;
      return off === 0 && Math.abs(head % 2 ? i + 0.5 - w / 2 : j + 0.5 - h / 2) < 2.5;
    });
  }
  // What stands in the rooms of one floor, each thing where there is room for it.
  private furnished(record: Structure, { floor, rooms }: Level, stairs: readonly StoodStair[]): StructureFixture[] {
    const plan = StructurePlan.of(record, { floor }), ground = new Ground(plan.width, plan.height), chance = new Chance(record.id);
    return plan.rooms.flatMap(room => {
      const { apse, pieces } = this.rooms.get(room.id)!, doors = Furnisher.doors(room, { ground, ways: plan.ways, leaving: plan.leaving });
      room.head = apse ? rooms.head(room.id) : Furnisher.head(room, doors, ground);
      const entered = StructureStood.entered(room, doors, ground);
      const stage = new Stage(ground, room, doors, chance);
      for (const s of stairs) { if (s.way.a === room.id || s.way.b === room.id) { stage.hold(ground.squares(StoodRooms.kept(s))); } }
      // What goes at the head goes by another wall where one comes in there.
      for (const piece of pieces) { stage.set(entered && piece.how === 'head' ? { ...piece, how: 'walls', n: 1 } : piece); }
      return stage.fixtures.map(({ kind, at, facing }): StructureFixture => ({ kind, room: room.id, at, facing }));
    });
  }
}
