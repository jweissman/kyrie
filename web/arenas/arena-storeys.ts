import type { Point } from 'kyr-cartographer';
import { ArenaDeck } from './arena-deck';
import { ArenaEye, type Seeing } from './arena-eye';
import type { ArenaFloors } from './arena-floors';
import type { ArenaLens } from './arena-lens';
import type { Storey, Storeys, Tile } from './arena-painter';
import type { Bound } from './arena-route';
import type { Arena, Box, Flight } from './arena-types';
import { ArenaStairs } from './arena-stairs';
import type { Over } from './arena-well';

// How a place is seen: its lens, whose squares are as high as whoever plays is; the view's size; and the canvas's
// points to one of the page's.
interface Seen { lens: ArenaLens; size: readonly [number, number]; points: number }
// Whoever plays there: where, how high, and on which stair, if on any.
interface Who { at: Point; up: number; stair?: Flight }

// All the storeys of the building that an arena is one of, as they are seen from it, and what is built there: told anew
// for each frame.
export class ArenaStoreys {
  private readonly over: Over;
  private readonly stairs: ArenaStairs;
  private constructor(private readonly arena: Arena, private readonly floors: ArenaFloors,
    private readonly own: NonNullable<Arena['storeyed']>) {
    this.stairs = new ArenaStairs(arena);
    // No part of storeys that lie beside one another is over whoever is on a lower one.
    this.over = { floors: own.beside ? [] : floors.all,
      masses: [...own.masses ?? [], ...own.solids?.over ?? []], stairs: own.stairs };
  }
  static of(arena: Arena, floors: ArenaFloors): ArenaStoreys | undefined {
    return arena.storeyed && new ArenaStoreys(arena, floors, arena.storeyed);
  }
  // ms: how long it is since the last frame; laid: what lies on its own floor besides the tiles of that.
  laid(seen: Seen, { at, up, stair }: Who, ms: number, laid: readonly Tile[] = []): { storeys: Storeys;
    more: boolean } {
    const { own, floors, over } = this, { lens, size, points } = seen;
    // Of a place made of solids it may be told which of its stairs go up under something (solids.under): on any other
    // there is open sky, and nothing of the floors is opened.
    const clear = !!stair && !!own.solids?.under && !own.solids.under.includes(stair.id);
    const well = floors.well.next({ at, up, ...stair && !clear && { stair: stair.id } },
      clear ? { floors: [], masses: own.solids?.over ?? [] } : over,
      { ...seen, ...own.solids?.opens && { opens: own.solids.opens } }, ms);
    let more = floors.well.more;
    const all = floors.all.map(({ arena, up: high, tiles, pieces }): Storey => {
      const seeing = ArenaEye.storey(lens, size, high - up);
      const [floor, ...stone] = [tiles, ...pieces].map(t => t.laid(seeing, size, points)), at = this.at(arena);
      more ||= floor!.more || stone.some(p => p.more);
      return { arena, at, up: high, view: ArenaStoreys.view(seeing, seen), solid: this.solid(high, seeing, points),
        tiles: arena === this.arena ? [...floor!.tiles, ...laid] : floor!.tiles,
        stone: stone.flatMap(p => p.tiles), carried: own.all[at + 1]?.up ?? high };
    });
    return { more, storeys: { own: all.find(s => s.arena === this.arena)!, under: all.filter(s => s.up < own.up),
      over: all.filter(s => s.up > own.up), view: ArenaStoreys.view(lens, seen), up,
      focal: ArenaEye.focal(size) * points,
      well: { ...well, at: [well.at[0] * points, well.at[1] * points], wide: well.wide * points } } };
  }
  private static view(lens: Seeing, { size: [wide, tall], points }: Seen): Storey['view'] {
    const [x, y] = lens.view([0, 0]);
    return { x: x * points, y: y * points, scale: lens.scale * points, wide: wide * points, tall: tall * points };
  }
  // The ground that a storey lies on.
  private solid(up: number, lens: Seeing, points: number): Box[] {
    return (this.own.masses ?? []).flatMap(({ ground, to, outline }) => {
      if (!ground || to !== up) { return []; }
      const [x, y] = lens.view(outline[0]!), [right, under] = lens.view(outline[2]!);
      return [[x * points, y * points, (right - x) * points, (under - y) * points] as const];
    });
  }
  // Its place among them, the lowest first.
  private at({ kind }: Arena): number { return this.own.all.findIndex(s => s.arena === kind); }
  // How far down a floor may be and still be gone to by pointing at it: one storey. What is lower is seen through fog.
  private static readonly plain = 4.5;
  // Which other storey is pointed at, and where on it: by a stair, its other end; or else the highest that is drawn
  // there and not open; nothing where that is the one that is stood on, or a building, or is too far down. up: how high
  // whoever plays is.
  pressed({ lens, size }: Pick<Seen, 'lens' | 'size'>, point: Point, up = this.own.up): Bound | undefined {
    const { own, floors } = this;
    for (const { arena, up: high } of [...floors.all].sort((a, b) => b.up - a.up)) {
      const at = ArenaEye.storey(lens, size, high - up).square(point);
      if (!ArenaDeck.holds(arena, at) || floors.well.opened(point, high)) { continue; }
      const stair = arena === this.arena && this.stairs.seen(z => ArenaEye.storey(lens, size, z - up).square(point));
      if (stair) { return { kind: own.all.find(s => s.up === stair.up)!.arena, at: stair.at }; }
      const here = arena === this.arena || up - high > ArenaStoreys.plain
        || this.stands(z => ArenaEye.storey(lens, size, z - up).square(point), high, point);
      return here ? undefined : { kind: arena.kind, at };
    }
    return undefined;
  }
  // Whether a building stands before a place at some height on the page, told where that is at its foot and at its top,
  // and is not open there.
  private stands(at: (up: number) => Point, over: number, point: Point): boolean {
    return (this.own.masses ?? []).some(({ from, to, ground, outline }) => !ground && to >= over + 0.5
      && !this.floors.well.opened(point, to)
      && ArenaDeck.crosses(outline, [at(Math.max(from, over)), at(to)], -Infinity));
  }
}
