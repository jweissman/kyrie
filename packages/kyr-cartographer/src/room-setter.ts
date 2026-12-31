import type { Chance } from './chance';
import { Ground } from './ground';
import { PlanWalls } from './plan-walls';
import { RoomShapes } from './room-shapes';
import type { AskedPlace, Box, PlanAsked, PlanRoom, RoomShape, Side } from './plan-types';
import { UseBooks, type UseBook } from './use-book';

// least: how few squares across it may be, for its doors to stand clear of one another.
interface Sized { place: AskedPlace; w: number; h: number; shape: RoomShape; least: number }
// How many squares each column (or row) of cells is across, and where it begins; how many there are in all, and where
// the first of all begins; and how far the plan had come, by the time.
interface Track { wide: Map<number, number>; from: Map<number, number>; whole: number; first: number;
  reach: Map<number, readonly [number, number]> }

// Where the rooms stand and how large each is. The cells they were given say which is beside which; a column of them is
// as wide as its widest room and no wider, with rock enough between two for a corridor. What is found or added later
// has its own cell where that is free, and else the nearest rock that will hold it.
export class RoomSetter {
  // The rock left at the edges, for the stairs that leave there, for a way led round the outside, and for what comes
  // later.
  static readonly margin = 9;
  readonly ground: Ground;
  readonly rooms: PlanRoom[] = [];
  private readonly sized: readonly Sized[];
  private readonly tracks: readonly [Track, Track];
  constructor(private readonly asked: PlanAsked, private readonly book: UseBook, private readonly chance: Chance,
    private readonly between: number) {
    this.sized = asked.places.map(place => this.size(place));
    this.tracks = [this.track(0), this.track(1)];
    const [across, down] = this.tracks;
    this.ground = new Ground(across.whole, down.whole, [across.first, down.first]);
  }
  // Those that come at one time. taken: whether anything goes over a square already.
  set(later: number, taken: (square: number) => boolean): void {
    for (const s of this.sized.filter(x => (x.place.later ?? 0) === later)) {
      const at = later ? this.about(s, taken) : this.own(s)!, { id, use = 'plain' } = s.place;
      if (!RoomShapes.fits(s.shape, at[2], at[3])) { s.shape = 'square'; }
      const own = this.chance.pick(`${id} head`, Ground.sides), head = s.shape === 'apse' ? this.upright(at, own) : own;
      const outline = RoomShapes.line(s.shape, at, { chance: this.chance.about(id), head });
      const squares = RoomShapes.squares(PlanWalls.line({ shape: s.shape, outline }), at, this.ground);
      this.rooms.push({ id, use, shape: s.shape, at, squares, outline, head });
      this.ground.carve(this.rooms.length, squares);
    }
  }
  // A rounded end is at the end of a room, never along its side.
  private upright([, , w, h]: Box, side: Side): Side {
    return w > h ? side % 2 ? side - 1 as Side : side : w < h && side % 2 === 0 ? side + 1 as Side : side;
  }
  private size(place: AskedPlace): Sized {
    const { asked } = this, use = UseBooks.of(this.book, place.use), own = this.chance.about(place.id);
    // A room there from the first says nothing of the ways cut into it since.
    const ways = [...asked.ways.filter(w => w.a === place.id || w.b === place.id),
      ...asked.leaving.filter(l => l.from === place.id)].filter(x => (x.later ?? 0) <= (place.later ?? 0)).length;
    // Room enough on its sides for the doors it is seen to have.
    const shape = place.shape ?? own.pick('shape', use.shapes[asked.made]);
    const enough = ways > 6 ? 7 : ways > 4 ? 6 : ways > 2 ? 5 : 3;
    // Where a wall bends no door is hung.
    const least = enough + (ways > 2 && (shape === 'cut' || shape === 'round') ? 1 : 0);
    const long = Math.max(least, own.whole('long', use.long[0], use.long[1]));
    const short = Math.max(least, own.whole('short', use.short[0], use.short[1]));
    // The line of a cave runs in from its bounds, here and there.
    const more = shape === 'cave' ? 1 : 0, turned = own.of('turned') < 0.5;
    const [w, h] = turned ? [short + more, long + more] : [long + more, short + more];
    return { place, w, h, shape, least };
  }
  // The columns of the rooms there from the first, each as wide as its widest; and past them on either side, as each
  // comes, those of what is later.
  private track(i: 0 | 1): Track {
    const wide = new Map<number, number>(), from = new Map<number, number>();
    const reach = new Map<number, readonly [number, number]>();
    let low = 0, high = 0;
    for (const later of [...new Set(this.sized.map(s => s.place.later ?? 0))].sort((a, b) => a - b)) {
      const now = new Map<number, number>(), was = [...wide.keys()].sort((a, b) => a - b), least = was[0]!,
        most = was.at(-1)!;
      for (const { place, w, h } of this.sized.filter(s => (s.place.later ?? 0) === later)) {
        const cell = place.at[i];
        if (!was.length || cell < least || cell > most) { now.set(cell, Math.max(now.get(cell) ?? 0, i ? h : w)); }
      }
      const cells = [...now.keys()].sort((a, b) => a - b), over = cells.filter(c => !was.length || c > most);
      for (const [n, cell] of over.entries()) {
        // A cell nothing stands in is still a way between two that are not neighbours.
        const last = n ? over[n - 1]! : was.length ? most : cell;
        from.set(cell, wide.size ? high + this.between + (cell - last > 1 ? this.between : 0) : 0);
        wide.set(cell, now.get(cell)!); high = from.get(cell)! + now.get(cell)!;
      }
      for (const cell of cells.filter(c => c < least && was.length).reverse()) {
        low -= this.between + now.get(cell)!;
        from.set(cell, low); wide.set(cell, now.get(cell)!);
      }
      reach.set(later, [low, high]);
    }
    const { margin } = RoomSetter, first = margin - low;
    return { wide, first, whole: first + high + margin,
      reach: new Map([...reach].map(([later, [a, b]]) => [later, [first + a - margin, first + b + margin]])),
      from: new Map([...from].map(([cell, at]) => [cell, at + first])) };
  }
  // Where a room stands in the cell it was given, none where that has no column or no row of its own.
  private own(s: Sized): Box | undefined {
    const [x, y] = this.tracks, [i, j] = s.place.at;
    if (!x.from.has(i) || !y.from.has(j)) { return undefined; }
    const [left, w] = this.along(s, 0), [top, h] = this.along(s, 1);
    return [left, top, w, h];
  }
  private along(s: Sized, i: 0 | 1): [number, number] {
    const track = this.tracks[i], cell = s.place.at[i], room = track.wide.get(cell)!, size = Math.min(i ? s.h
      : s.w, room);
    return [track.from.get(cell)! + this.chance.whole(`${s.place.id} set ${i}`, 0, room - size), size];
  }
  // The nearest to its own cell that is all rock, and rock about it; smaller where it must be.
  private about(s: Sized, taken: (square: number) => boolean): Box {
    const own = this.own(s), to = [this.middle(s, 0), this.middle(s, 1)] as const;
    if (own && Math.min(own[2], own[3]) >= Math.min(s.least, s.w, s.h) && this.free(own, 2, taken)) { return own; }
    const [[left, right], [top, foot]] = this.tracks.map(t => t.reach.get(s.place.later!)!) as
      [readonly [number, number], readonly [number, number]];
    for (const [w, h, rock] of [[s.w, s.h, 2], [s.least, s.least, 2], [s.least, s.least, 1], [s.least, 4, 1],
      [4, s.least, 1], [4, 4, 2], [3, 3, 2], [3, 3, 1]] as const) {
      let best: Box | undefined, least = Infinity;
      for (let y = top + 1; y + h < foot; y++) {
        for (let x = left + 1; x + w < right; x++) {
          const far = Math.hypot(x + w / 2 - to[0], y + h / 2 - to[1]);
          if (far < least && this.free([x, y, w, h], rock, taken)) { best = [x, y, w, h]; least = far; }
        }
      }
      if (best) { return best; }
    }
    throw new Error(`There is no room on the plan for ${s.place.id}`);
  }
  // The middle of a cell; of one with no column of its own, the middle of the rock between those on either side.
  private middle(s: Sized, i: 0 | 1): number {
    const { from, wide } = this.tracks[i], cell = s.place.at[i], cells = [...from.keys()].sort((a, b) => a - b);
    if (from.has(cell)) { return from.get(cell)! + wide.get(cell)! / 2; }
    const below = cells.findLast(c => c < cell)!, above = cells.find(c => c > cell)!;
    return (from.get(below)! + wide.get(below)! + from.get(above)!) / 2;
  }
  private free([x, y, w, h]: Box, rock: number, taken: (square: number) => boolean): boolean {
    for (let j = Math.max(0, y - rock); j < Math.min(this.ground.height, y + h + rock); j++) {
      for (let i = Math.max(0, x - rock); i < Math.min(this.ground.width, x + w + rock); i++) {
        const s = this.ground.square(i, j);
        if (this.ground.room[s] || taken(s)) { return false; }
      }
    }
    return true;
  }
}
