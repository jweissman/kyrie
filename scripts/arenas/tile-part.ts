import { mkdirSync } from 'node:fs';
import { PlanRelief, StructurePlan, type FloorPlan, type Picture, type Structure } from 'kyr-cartographer';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import { Arenas } from '../../src/topology/arenas/arenas';
import { Mosaic } from './mosaic';
import { Pictures } from './pictures';

// What is painted: an arena by its kind and its key, or a building by the file its record is in; and the folder its
// tiles go to.
export interface Painted { what: string; key: string; to: string }

// The tiles of a floor, a part of it at a time; so that several can be at it at once (TileHands).
export class TilePart {
  static readonly how = { units: [12, 24, 48], tile: 480, over: 2 } as const;
  static readonly most = 48;
  // How many squares are painted at a time, each way: what lies about them is painted too and left off.
  static readonly by = 30;
  readonly box: Picture['box'];
  private constructor(private readonly plan: FloorPlan, private readonly to: string) {
    this.box = PlanRelief.box(plan);
  }
  static async of({ what, key, to }: Painted): Promise<TilePart> {
    return new TilePart(what.endsWith('.json') ? StructurePlan.of(await Bun.file(what).json() as Structure)
      : ArenaSheets.plan(Arenas.of(what, key)), to);
  }
  // One part, its corner so many squares from that of the whole: its tiles at the largest size are written; and itself
  // at half of that, to be put together with the others.
  async paint([x, y]: readonly [number, number]): Promise<Mosaic> {
    const { by, most } = TilePart, [left, top, wide, tall] = this.box;
    // A square more on every side is painted, for what a tile has over its edge.
    const { wide: w, tall: h, rgba } = ArenaSheets.painted(this.plan, most,
      [left + x - 1, top + y - 1, by + 2, by + 2]);
    const part = new Mosaic(w, h, rgba);
    await this.cut(part, most, [x, y, Math.min(by, wide - x), Math.min(by, tall - y)], 1);
    return part.half();
  }
  // The tiles of so much of it, told in squares from the corner of the whole; more: how many squares there are before
  // that in what they are cut from. It says how many were written.
  async cut(all: Mosaic, unit: number, [x, y, w, h]: Picture['box'], more = 0): Promise<number> {
    const { tile, over } = TilePart.how, across = tile / unit;
    let written = 0;
    mkdirSync(`${this.to}/${unit}`, { recursive: true });
    for (let j = 0; j < h; j += across) {
      for (let i = 0; i < w; i += across) {
        const cut = all.tile([(i + more) * unit - over, (j + more) * unit - over], tile + 2 * over);
        if (!cut) { continue; }
        await Pictures.write(cut, `${this.to}/${unit}/${(x + i) / across}-${(y + j) / across}.webp`, 80);
        written++;
      }
    }
    return written;
  }
}
