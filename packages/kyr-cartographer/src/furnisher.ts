import type { FloorLaying } from './floor-laying';
import { Ground } from './ground';
import type { PlanFixture, PlanLeaving, PlanRoom, PlanWay, Side } from './plan-types';
import { Stage } from './stage';
import { UseBooks } from './use-book';

// Each room furnished: what the world has in it, then what it was for, then what has come of it since.
export class Furnisher {
  static of(laying: FloorLaying, rooms: readonly PlanRoom[]): PlanFixture[] {
    const { asked, ground, chance, book } = laying, places = new Map(asked.places.map(p => [p.id, p]));
    return rooms.flatMap(room => {
      const doors = this.doors(room, laying), place = places.get(room.id)!;
      if (room.shape !== 'apse') { room.head = this.head(room, doors, ground); }
      const stage = new Stage(ground, room, doors, chance);
      const holes = laying.leaving.filter(l => l.inside && l.room === room.id);
      stage.hold(holes.flatMap(l => {
        const s = ground.square(l.at[0], l.at[1]);
        return [s, ...Ground.sides.map(d => ground.next(s, d))];
      }));
      for (const { id, kind } of place.has ?? []) { stage.stand(id, kind); }
      stage.hold(room.squares.filter(s => laying.wet.has(s)));
      const age = place.age ?? asked.age, wet = place.wet ?? asked.wet;
      const { pieces } = UseBooks.of(book, room.use), left = book.left?.(asked.made, age, wet) ?? [];
      for (const [i, piece] of [...pieces, ...left].entries()) {
        const rough = asked.made === 'cave' ? book.rough?.[piece.kind] : undefined;
        stage.set(rough ? { ...piece, kind: rough, across: 1, along: 1 } : piece, i < pieces.length ? 'use' : 'age');
      }
      return stage.fixtures;
    });
  }
  // What stands in the rooms already, once a way has been cut into them: all of it but what is in that way, which has
  // been carried off.
  static cleared(laying: FloorLaying, fixtures: readonly PlanFixture[]): PlanFixture[] {
    return laying.rooms.flatMap(room => {
      const doors = this.doors(room, laying), { ground } = laying, own = new Set(room.squares);
      const stand = fixtures.filter(f => f.room === room.id);
      let left = stand.filter(f => f.of !== undefined || !ground.squares(f.at).some(s => doors.includes(s)));
      while (!Stage.crossed({ doors, own, ground }, left.map(f => f.at))) {
        const last = left.findLast(f => f.of === undefined);
        if (!last) { break; }
        left = left.filter(f => f !== last);
      }
      // Lights stand on both sides of an altar, or on neither.
      const lights = left.filter(f => f.kind === 'brazier' && f.of === undefined);
      return lights.length === 1 && left.some(f => f.kind === 'altar') ? left.filter(f => f !== lights[0]) : left;
    });
  }
  // The squares of a room its ways and its stairs come into.
  static doors(room: PlanRoom, { ground, ways, leaving }: { ground: Ground; ways: readonly PlanWay[];
    leaving: readonly PlanLeaving[] }): number[] {
    const own = new Set(room.squares);
    const by = ways.flatMap(w => [w.a === room.id ? w.squares[0]! : -1, w.b === room.id ? w.squares.at(-1)! : -1]);
    const stairs = leaving.filter(l => l.room === room.id && !l.inside).flatMap(({ at, side }) =>
      ground.squares(at).map(s => ground.next(s, Ground.back(side))));
    return [...new Set([...by, ...stairs])].filter(s => own.has(s));
  }
  // The end of a room farthest from its doors; of a room as long as it is broad, any side.
  static head({ at: [x, y, w, h], head }: PlanRoom, doors: readonly number[], ground: Ground): Side {
    const sides: readonly Side[] = w > h ? [0, 2] : h > w ? [1, 3] : [3, 0, 1, 2];
    if (!doors.length) { return sides.includes(head) ? head : sides[0]!; }
    const off = sides.map(side => doors.reduce((sum, s) => {
      const i = ground.x(s) - x, j = ground.y(s) - y;
      const far = side === 0 ? w - 1 - i : side === 1 ? h - 1 - j : side === 2 ? i : j;
      return sum + Math.min(far, 3);
    }, 0));
    return sides.reduce((a, b, n) => off[n]! > off[sides.indexOf(a)]! ? b : a);
  }
}
