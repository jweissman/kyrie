import type { Chance } from './chance';
import { Ground } from './ground';
import type { PlanAsked, PlanFixture, PlanLeaving, PlanRoom, PlanWay, Side } from './plan-types';
import { RoomUses } from './room-uses';
import { Stage } from './stage';

// Each room furnished: what the world has in it, then what it was for, then what has come of it since.
export class Furnisher {
  static of(asked: PlanAsked, laid: { ground: Ground; rooms: readonly PlanRoom[]; ways: readonly PlanWay[];
    leaving: readonly PlanLeaving[]; wet: ReadonlySet<number>; chance: Chance }): PlanFixture[] {
    const places = new Map(asked.places.map(p => [p.id, p]));
    return laid.rooms.flatMap(room => {
      const doors = this.doors(room, laid), place = places.get(room.id)!;
      if (room.shape !== 'apse') { room.head = this.head(room, doors, laid.ground); }
      const stage = new Stage(laid.ground, room, doors, laid.chance), holes = laid.leaving.filter(l => l.inside && l.room === room.id);
      stage.hold(holes.map(l => laid.ground.square(l.at[0], l.at[1])));
      for (const { id, kind } of place.has ?? []) { stage.stand(id, kind); }
      stage.hold(room.squares.filter(s => laid.wet.has(s)));
      const age = place.age ?? asked.age, wet = place.wet ?? asked.wet;
      for (const piece of [...RoomUses.all[room.use].pieces, ...RoomUses.left(asked.made, age, wet)]) {
        const rough = asked.made === 'cave' ? RoomUses.rough[piece.kind] : undefined;
        stage.set(rough ? { ...piece, kind: rough, across: 1, along: 1 } : piece);
      }
      return stage.fixtures;
    });
  }
  // The squares of a room its ways and its stairs come into.
  static doors(room: PlanRoom, { ground, ways, leaving }: { ground: Ground; ways: readonly PlanWay[];
    leaving: readonly PlanLeaving[] }): number[] {
    const own = new Set(room.squares);
    const by = ways.flatMap(w => [w.a === room.id ? w.squares[0]! : -1, w.b === room.id ? w.squares.at(-1)! : -1]);
    const stairs = leaving.filter(l => l.room === room.id && !l.inside).flatMap(({ at: [x, y, w, h], side }) =>
      Array.from({ length: w * h }, (_, i) => ground.next(ground.square(x + i % w, y + Math.floor(i / w)), Ground.back(side))));
    return [...new Set([...by, ...stairs])].filter(s => own.has(s));
  }
  // The end of a room farthest from its doors; of a room as long as it is broad, any side.
  private static head({ at: [x, y, w, h], head }: PlanRoom, doors: readonly number[], ground: Ground): Side {
    const sides: readonly Side[] = w > h ? [0, 2] : h > w ? [1, 3] : [3, 0, 1, 2];
    if (!doors.length) { return sides.includes(head) ? head : sides[0]!; }
    const off = (side: Side) => doors.reduce((sum, s) => {
      const i = ground.x(s) - x, j = ground.y(s) - y;
      const far = side === 0 ? w - 1 - i : side === 1 ? h - 1 - j : side === 2 ? i : j;
      return sum + Math.min(far, 3);
    }, 0);
    return sides.reduce((a, b) => off(b) > off(a) ? b : a);
  }
}
