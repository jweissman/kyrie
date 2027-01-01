import { StructureJoined, type Point, type StructureWay } from 'kyr-cartographer';
import type { Arena } from './arena-types';

// A part of a place that is told by itself, as an arena is, in squares from its own corner. at: where that corner is in
// the frame of what it is built on to, which may be north or west of that one's own. ways: how one goes from the one
// to the other, told in that frame.
export interface ArenaWing { part: Arena; at: Point; ways: readonly StructureWay[] }

// What is built on to an arena, and the two one ground, with no page between. A wing is drawn up apart and can be
// looked at by itself; and nothing of what it is built on to is moved, nor its stone laid otherwise (StructureJoined).
export class ArenaWings {
  static joined(main: Arena, wings: readonly ArenaWing[]): Arena {
    const record = StructureJoined.of(main.record, wings.map(({ part, at, ways }) =>
      ({ record: part.record, at, ways }))), from = record.from!;
    const [x, y] = main.record.from ?? [0, 0];
    const parts = [this.moved(main, [from[0] - x, from[1] - y]), ...wings.map(({ part, at }) =>
      this.moved(part, StructureJoined.point(at, from)))];
    return { ...parts[0]!, record, from, spawns: parts.flatMap(p => p.spawns),
      crystals: parts.flatMap(p => p.crystals ?? []), phases: parts.flatMap(p => p.phases ?? []),
      water: parts.flatMap(p => p.water ?? []),
      roosts: parts.flatMap(p => p.roosts ?? []) };
  }
  private static moved(arena: Arena, by: Point): Arena {
    const { start, spawns, crystals = [], phases = [], water = [], roosts = [] } = arena;
    const [to, box, line] = [StructureJoined.point, StructureJoined.box, StructureJoined.line];
    return { ...arena, start: to(start, by),
      spawns: spawns.map(s => ({ ...this.at(s, by), ...s.through && { through: box(s.through, by) } })),
      crystals: crystals.map(c => ({ ...this.at(c, by), stand: to(c.stand, by) })),
      phases: phases.map(p => this.at(p, by)), roosts: roosts.map(r => this.at(r, by)),
      water: water.map(w => ({ ...w, at: line(w.at, by), seen: line(w.seen, by) })) };
  }
  private static at<T extends { at: Point }>(one: T, by: Point): T {
    return { ...one, at: StructureJoined.point(one.at, by) };
  }
}
