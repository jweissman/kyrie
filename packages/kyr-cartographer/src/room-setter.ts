import type { Chance } from './chance';
import { Ground } from './ground';
import { RoomShapes } from './room-shapes';
import { RoomUses } from './room-uses';
import type { AskedPlace, Box, PlanAsked, PlanRoom, RoomShape, Side } from './plan-types';

interface Sized { place: AskedPlace; w: number; h: number; shape: RoomShape }
// How many squares each column (or row) of cells is across, and where it begins.
interface Track { wide: Map<number, number>; from: Map<number, number>; whole: number }

// Where the rooms stand and how large each is. The cells they were given say which is beside which; a column of them is
// as wide as its widest room and no wider, with rock enough between two for a corridor. The rooms found only later
// take the room there is, so that no gap says that something is there.
export class RoomSetter {
  // The rock left at the edges, for the stairs that leave there and for a way led round the outside.
  static readonly margin = 5;
  static set(asked: PlanAsked, chance: Chance, between: number): { ground: Ground; rooms: PlanRoom[] } {
    const sized = asked.places.map(place => this.sized(asked, place, chance));
    const [across, down] = [this.track(sized, 0, between), this.track(sized, 1, between)];
    const ground = new Ground(across.whole, down.whole);
    const rooms = sized.map((s, i) => {
      const at = this.at(s, [across, down], chance), own = chance.pick(`${s.place.id} head`, Ground.sides);
      const head = s.shape === 'apse' ? this.upright(at, own) : own;
      const outline = RoomShapes.line(s.shape, at, { chance: chance.about(s.place.id), head });
      const squares = RoomShapes.squares(outline, at, ground);
      ground.carve(i + 1, squares);
      return { id: s.place.id, use: s.place.use ?? 'plain' as const, shape: s.shape, at, squares, outline, head };
    });
    return { ground, rooms };
  }
  // A rounded end is at the end of a room, never along its side.
  private static upright([, , w, h]: Box, side: Side): Side {
    return w > h ? side % 2 ? side - 1 as Side : side : w < h && side % 2 === 0 ? side + 1 as Side : side;
  }
  private static sized(asked: PlanAsked, place: AskedPlace, chance: Chance): Sized {
    const use = RoomUses.all[place.use ?? 'plain'], own = chance.about(place.id);
    const ways = [...asked.ways.filter(w => !w.later && (w.a === place.id || w.b === place.id)),
      ...asked.leaving.filter(l => l.from === place.id)].length;
    // Room enough on its sides for the doors it is seen to have.
    const least = ways > 6 ? 6 : ways > 4 ? 5 : ways > 2 ? 4 : 3;
    const long = Math.max(least, own.whole('long', use.long[0], use.long[1]));
    const short = Math.max(least, own.whole('short', use.short[0], use.short[1]));
    const shape = place.shape ?? own.pick('shape', use.shapes[asked.made]);
    // The line of a cave runs in from its bounds, here and there.
    const more = shape === 'cave' ? 1 : 0, turned = own.of('turned') < 0.5;
    const [w, h] = turned ? [short + more, long + more] : [long + more, short + more];
    return { place, w, h, shape };
  }
  // The widest of each column's rooms, of those there from the first where it has any.
  private static track(sized: readonly Sized[], i: 0 | 1, between: number): Track {
    const wide = new Map<number, number>(), from = new Map<number, number>();
    for (const later of [false, true]) {
      const now = new Map<number, number>();
      for (const s of sized.filter(x => !!x.place.later === later && !wide.has(x.place.at[i]))) {
        now.set(s.place.at[i], Math.max(now.get(s.place.at[i]) ?? 0, i ? s.h : s.w));
      }
      for (const [cell, n] of now) { wide.set(cell, n); }
    }
    let at = this.margin, last: number | undefined;
    for (const cell of [...wide.keys()].sort((a, b) => a - b)) {
      // A cell nothing stands in is still a way between two that are not neighbours.
      at += last === undefined ? 0 : wide.get(last)! + between + (cell - last > 1 ? between : 0);
      from.set(cell, at); last = cell;
    }
    return { wide, from, whole: last === undefined ? 1 : at + wide.get(last)! + this.margin };
  }
  private static at(s: Sized, tracks: readonly [Track, Track], chance: Chance): Box {
    const [x, w] = this.along(s, tracks[0], 0, chance), [y, h] = this.along(s, tracks[1], 1, chance);
    if (!RoomShapes.fits(s.shape, w, h)) { s.shape = 'square'; }
    return [x, y, w, h];
  }
  private static along(s: Sized, track: Track, i: 0 | 1, chance: Chance): [number, number] {
    const cell = s.place.at[i], room = track.wide.get(cell)!, size = Math.min(i ? s.h : s.w, room);
    return [track.from.get(cell)! + chance.whole(`${s.place.id} set ${i}`, 0, room - size), size];
  }
}
