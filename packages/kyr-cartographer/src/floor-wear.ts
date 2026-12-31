import type { FloorLaying } from './floor-laying';
import { Furnisher } from './furnisher';
import type { Lying, PlanRoom } from './plan-types';
import { UseBooks } from './use-book';

// How the floor lies on every square: whole, or worn where most have walked, or cracked and gone in patches where it is
// old, and under water where that has come in.
export class FloorWear {
  // The squares under water: in a room made to hold it, all but a walk about the edge; in a wet one, where it lies low.
  static wet(laying: FloorLaying, rooms: readonly PlanRoom[]): Set<number> {
    const { asked, ground, leaving, chance, book } = laying, out = new Set<number>(), [ox, oy] = ground.from;
    for (const room of rooms) {
      const wet = asked.places.find(p => p.id === room.id)!.wet ?? asked.wet, doors = Furnisher.doors(room, laying);
      const holes = leaving.filter(l => l.inside && l.room === room.id).map(l => ground.square(l.at[0], l.at[1]));
      const { floods } = UseBooks.of(book, room.use);
      const [x, y, w, h] = room.at, dry = new Set([...doors, ...holes].flatMap(d => ground.round(d)));
      for (const s of room.squares) {
        const i = ground.x(s), j = ground.y(s);
        const u = (i + 0.5 - x - w / 2) / (w / 2 - 0.9), v = (j + 0.5 - y - h / 2) / (h / 2 - 0.9);
        const low = floods ? u * u + v * v < 1
          : chance.field(i - ox, j - oy, { across: 4, which: 7 }) < wet * 0.13;
        if (low && !dry.has(s)) { out.add(s); }
      }
    }
    return out;
  }
  static of(laying: FloorLaying): Lying[] {
    const { asked, ground, rooms, ways, wet, trodden } = laying;
    const out = new Array<Lying>(ground.width * ground.height).fill('');
    for (const room of rooms) {
      const age = asked.places.find(p => p.id === room.id)!.age ?? asked.age;
      for (const s of room.squares) { out[s] = wet.has(s) ? 'water' : this.lying(laying, s, age, trodden.has(s)); }
    }
    for (const { squares } of ways) {
      for (const s of squares.slice(1, -1)) { out[s] = this.lying(laying, s, asked.age, true); }
    }
    return out;
  }
  private static lying({ ground, chance }: FloorLaying, square: number, age: number, trodden: boolean): Lying {
    const x = ground.x(square) - ground.from[0], y = ground.y(square) - ground.from[1], own = chance.at(x, y, 2);
    const low = chance.field(x, y, { across: 3.5, which: 1 });
    if (low < age * 0.11 && own < 0.7) { return 'missing'; }
    if (low < 0.12 + age * 0.14 && own > 0.55) { return 'cracked'; }
    return trodden && own < 0.35 + age * 0.2 ? 'worn' : 'whole';
  }
  // The straight ways across each room from its doors to its middle.
  static trodden(laying: FloorLaying, rooms: readonly PlanRoom[]): Set<number> {
    const { ground } = laying, out = new Set<number>();
    for (const room of rooms) {
      const [x, y, w, h] = room.at, mx = x + (w - 1) / 2, my = y + (h - 1) / 2;
      for (const door of Furnisher.doors(room, laying)) {
        const i = ground.x(door), j = ground.y(door), n = Math.ceil(Math.max(Math.abs(mx - i), Math.abs(my - j), 1));
        for (let k = 0; k <= n; k++) {
          out.add(ground.square(Math.round(i + (mx - i) * k / n), Math.round(j + (my - j) * k / n)));
        }
      }
    }
    return out;
  }
}
