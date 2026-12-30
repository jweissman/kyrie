import type { Chance } from './chance';
import type { Ground } from './ground';
import { Furnisher } from './furnisher';
import type { AskedPlace, Lying, PlanAsked, PlanLeaving, PlanRoom, PlanWay } from './plan-types';

interface Laid { ground: Ground; rooms: readonly PlanRoom[]; ways: readonly PlanWay[]; leaving: readonly PlanLeaving[];
  chance: Chance }

// How the floor lies on every square: whole, or worn where most have walked, or cracked and gone in patches where it is
// old, and under water where that has come in.
export class FloorWear {
  // The squares under water: in a room made to hold it, all but a walk about the edge; in a wet one, where it lies low.
  static wet(asked: PlanAsked, { ground, rooms, ways, leaving, chance }: Laid): Set<number> {
    const places = new Map(asked.places.map(p => [p.id, p])), out = new Set<number>();
    for (const room of rooms) {
      const wet = places.get(room.id)!.wet ?? asked.wet, doors = Furnisher.doors(room, { ground, ways, leaving });
      const holes = leaving.filter(l => l.inside && l.room === room.id).map(l => ground.square(l.at[0], l.at[1]));
      const [x, y, w, h] = room.at, dry = new Set([...doors, ...holes].flatMap(d => ground.round(d)));
      for (const s of room.squares) {
        const i = ground.x(s), j = ground.y(s);
        const u = (i + 0.5 - x - w / 2) / (w / 2 - 0.9), v = (j + 0.5 - y - h / 2) / (h / 2 - 0.9);
        const low = room.use === 'pool' ? u * u + v * v < 1 : chance.field(i, j, { across: 4, which: 7 }) < wet * 0.13;
        if (low && !dry.has(s)) { out.add(s); }
      }
    }
    return out;
  }
  static of(asked: PlanAsked, laid: Laid, wet: ReadonlySet<number>): Lying[] {
    const { ground, rooms, ways } = laid, out = new Array<Lying>(ground.width * ground.height).fill('');
    const places = new Map(asked.places.map(p => [p.id, p]));
    for (const room of rooms) {
      const trodden = this.trodden(room, laid), age = this.age(asked, places.get(room.id));
      for (const s of room.squares) { out[s] = wet.has(s) ? 'water' : this.lying(laid, s, age, trodden.has(s)); }
    }
    for (const { squares } of ways) {
      for (const s of squares.slice(1, -1)) { out[s] = this.lying(laid, s, asked.age, true); }
    }
    return out;
  }
  private static age(asked: PlanAsked, place?: AskedPlace): number { return place?.age ?? asked.age; }
  private static lying({ ground, chance }: Laid, square: number, age: number, trodden: boolean): Lying {
    const x = ground.x(square), y = ground.y(square), own = chance.at(x, y, 2);
    const low = chance.field(x, y, { across: 3.5, which: 1 });
    if (low < age * 0.11 && own < 0.7) { return 'missing'; }
    if (low < 0.12 + age * 0.14 && own > 0.55) { return 'cracked'; }
    return trodden && own < 0.35 + age * 0.2 ? 'worn' : 'whole';
  }
  // The straight ways across a room from each of its doors to its middle.
  private static trodden(room: PlanRoom, laid: Laid): Set<number> {
    const { ground } = laid, [x, y, w, h] = room.at, out = new Set<number>();
    const mx = x + (w - 1) / 2, my = y + (h - 1) / 2;
    for (const door of Furnisher.doors(room, laid)) {
      const i = ground.x(door), j = ground.y(door), n = Math.ceil(Math.max(Math.abs(mx - i), Math.abs(my - j), 1));
      for (let k = 0; k <= n; k++) {
        out.add(ground.square(Math.round(i + (mx - i) * k / n), Math.round(j + (my - j) * k / n)));
      }
    }
    return out;
  }
}
