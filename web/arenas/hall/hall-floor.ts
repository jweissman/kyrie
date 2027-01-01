import type { Point } from 'kyr-cartographer';
import type { ArenaLens } from '../arena-lens';
import { ArenaOver } from '../arena-over';
import type { ArenaPainter, Thing, Tile } from '../arena-painter';
import { ArenaStrips } from '../arena-strips';
import { ArenaTiles } from '../arena-tiles';
import type { Arena } from '../arena-types';
import { HallSquares } from './hall-squares';

// What of a frame a floor is asked for: how large the page is, how many points of the canvas there are to one of the
// page's, where whoever plays is and who comes near them, and how many milliseconds have gone by.
export interface Seen { size: readonly [number, number]; points: number; by: readonly Point[]; ms: number }
// What a hall is seen to be: its floor, what hangs over it, and what stands on it and never moves.
export interface Laid { tiles: readonly Tile[]; over: readonly Tile[]; things: readonly Thing[] }
export interface HallFloor { laid(seen: Seen): Laid; ready?(): Promise<void>; drop?(): void;
  hides?(at: Point): boolean }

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
    this.strips = new ArenaStrips({ arena: { ...arena, loose: [] } }, painter, how.wake);
  }
  static of(arena: Arena | undefined, lens: ArenaLens, painter: ArenaPainter, small: boolean): HallFloor {
    return arena ? new HallTiles(arena, lens, painter, small) : new HallSquares(lens);
  }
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
