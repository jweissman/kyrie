import type { Point } from 'kyr-cartographer';
import type { ArenaLens } from '../arena-lens';
import { ArenaOver } from '../arena-over';
import type { ArenaPainter, Frame, Stood, Thing, Tile } from '../arena-painter';
import { ArenaStrips } from '../arena-strips';
import { ArenaTiles } from '../arena-tiles';
import type { Arena } from '../arena-types';
import { HallPlaced } from './hall-placed';
import { HallSquares } from './hall-squares';

// What of a frame a floor is asked for: how large the page is, how many points of the canvas there are to one of the
// page's, where whoever plays is and who comes near them, and how many milliseconds have gone by. up: how high whoever
// plays is, where that is not by where they stand.
export interface Seen { size: readonly [number, number]; points: number; by: readonly Point[]; ms: number;
  up?: number | undefined }
// What a hall is seen to be: its floor, what hangs over it, and what stands on it and never moves. place: what a frame
// has of a place that is walked, which has its own light; jar: by what kind of its things a jar is drawn in the round.
export interface Laid { tiles: readonly Tile[]; over: readonly Tile[]; things: readonly (Stood | Thing)[];
  place?: Pick<Frame, 'storeys' | 'loose'>; jar?: string | undefined }
export interface HallFloor { laid(seen: Seen): Laid; ready?(): Promise<void>; drop?(): void;
  hides?(at: Point): boolean }

// find: any other storey of the same place.
export interface Floored { arena?: Arena | undefined; find?: ((kind: string) => Arena | undefined) | undefined }

// The floor of an arena as it was painted (ArenaTiles), with the crown of its tree over it and its crystals upon it.
// What is loose in it is left out: the rules of the hall know of none of that, and it would be walked through.
export class HallTiles implements HallFloor {
  private readonly tiles: ArenaTiles;
  private readonly over: ArenaOver;
  private readonly strips: ArenaStrips;
  // Whether a picture may yet be handed to the painter in this frame.
  private room = true;
  private static readonly ceiling = (small: boolean): number => (small ? 48 : 96) * 2 ** 20;
  constructor(private readonly arena: Arena, private readonly lens: ArenaLens, painter: ArenaPainter, small: boolean) {
    const how = { ceiling: HallTiles.ceiling(small), painter, wait: HallTiles.soon, wake: HallTiles.wakes,
      room: this.roomed.bind(this) };
    this.tiles = new ArenaTiles(arena, how);
    this.over = new ArenaOver(arena, how);
    this.strips = new ArenaStrips({ ...arena, loose: [] }, painter, how.wake);
  }
  // Only a hall that no place was drawn for has a floor of squares.
  static of({ arena, find = HallTiles.none }: Floored, lens: ArenaLens, painter: ArenaPainter,
    small: boolean): HallFloor {
    if (arena?.storeyed) { return new HallPlaced(arena, lens, painter, { ceiling: HallTiles.ceiling(small), find }); }
    return arena ? new HallTiles(arena, lens, painter, small) : new HallSquares(lens);
  }
  private static none(this: void): undefined { /* It has no other storey. */ }
  private static async soon(this: void): Promise<void> { await new Promise(done => { setTimeout(done, 4); }); }
  // Every frame is drawn here, and none need be asked for.
  private static wakes(this: void): void { /* The next frame is coming. */ }
  private roomed(): boolean { const { room } = this; this.room = false; return room; }
  async ready(): Promise<void> { await Promise.all([this.tiles.ready(), this.over.ready()]); }
  drop(): void { for (const one of [this.tiles, this.over, this.strips]) { one.drop(); } }
  hides(at: Point): boolean { return this.over.hides(at); }
  laid({ size, points, by, ms }: Seen): Laid {
    const { lens } = this;
    this.room = true;
    const { tiles } = this.tiles.laid(lens, size, points);
    return { tiles, over: this.over.laid({ lens, size, points }, by, ms).tiles, things: this.crystals(size) };
  }
  private crystals([wide, tall]: readonly [number, number]): Thing[] {
    const { lens, arena: { crystals = [], kinds = {} } } = this, [l, t] = lens.square([0, 0]);
    const [r, b] = lens.square([wide, tall]), out: Thing[] = [];
    for (const { cut, at, reach } of crystals) {
      const look = kinds[`gem-${cut}`], picture = look && this.strips.of(look.file);
      if (!picture || at[0] < l - 4 || at[0] > r + 4 || at[1] < t - 4 || at[1] > b + 4) { continue; }
      const { size: [w, h], foot, unit, file } = look;
      out.push({ key: file, picture, cut: [0, 0, w, h], shade: [0, h, w, h], foot, unit, at, up: 0, wide: reach });
    }
    return out;
  }
}
