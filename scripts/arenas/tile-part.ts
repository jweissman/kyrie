import { mkdirSync } from 'node:fs';
import { LooseThings, Overhead, PlanRelief, StructurePlan, type FloorPlan, type OverLayer, type Picture,
  type Structure } from 'kyr-cartographer';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import { ArenaBook } from './arena-book';
import { Mosaic } from './mosaic';
import { Pictures } from './pictures';

// What is painted: an arena by its kind and its key, or a building by the file its record is in; and the folder its
// tiles go to.
export interface Painted { what: string; key: string; to: string }
// One part of it: its corner, so many squares from that of the whole; and of what is over the floor (Overhead) which
// layer, or none for the floor itself.
export interface PartAsked { at: readonly [x: number, y: number]; layer: '' | OverLayer }

// The tiles of a floor, a part of it at a time; so that several can be at it at once (TileHands). What is loose on it
// is not there, and is pictured by itself (LooseTiles).
export class TilePart {
  static readonly how = { units: [12, 24, 48], tile: 480, over: 2 } as const;
  static readonly most = 48;
  // How many squares are painted at a time, each way: what lies about them is painted too and left off. It is a tile
  // and no less of the middle size, so that each part is cut at that by whoever painted it. The more there are, the
  // more memory it takes, by their square.
  static readonly by = 20;
  readonly box: Picture['box'];
  private constructor(private readonly plan: FloorPlan, private readonly to: string) {
    this.box = PlanRelief.box(plan);
  }
  static async of({ what, key, to }: Painted): Promise<TilePart> {
    return new TilePart(LooseThings.apart(what.endsWith('.json')
      ? StructurePlan.of(await Bun.file(what).json() as Structure) : ArenaBook.all.laid(what, key).plan).floor, to);
  }
  // Its tiles at the two larger sizes are written; and itself at the smallest, to be put together with the others: so
  // nobody holds more of a floor at a time than a part of it, but for that. Nothing, where there is nothing on it.
  async paint({ at: [x, y], layer }: PartAsked): Promise<Mosaic | undefined> {
    const { by, most } = TilePart, [left, top, wide, tall] = this.box;
    // A square more on every side is painted, for what a tile has over its edge.
    const box = [left + x - 1, top + y - 1, by + 2, by + 2] as const;
    const { wide: w, tall: h, rgba } = layer ? Overhead.picture(this.plan, layer, most, box) : this.floor(box);
    const part = new Mosaic(w, h, rgba);
    if (!layer) { this.opened(part, box); }
    const own = [x, y, Math.min(by, wide - x), Math.min(by, tall - y)] as const;
    if (!await this.cut(part, [layer, most], own, 1)) { return undefined; }
    const half = part.half();
    await this.cut(half, [layer, most / 2], own, 1);
    return half.half();
  }
  // Of a town nothing is painted in a stair that goes down: it is built there, and seen through the floor.
  private opened(part: Mosaic, [left, top]: Picture['box']): void {
    if (!this.plan.shapes?.town) { return; }
    for (const { at: [x, y, w, h], by, goes, inside } of this.plan.leaving) {
      if (by === 'stair' && inside && goes === 'down') {
        const at = [x - left, y - top, w, h].map(n => Math.round(n * TilePart.most));
        part.clear(at as [number, number, number, number]);
      }
    }
  }
  // What it was laid out with is given back before it is painted, and not when the room for it has run out.
  private floor(part: Picture['box']): Picture {
    const relief = ArenaSheets.relief(this.plan, TilePart.most, { part, cold: true });
    Bun.gc(true);
    return relief.picture();
  }
  // There is a folder for each size, whether anything comes to be in it or not.
  static folders(to: string, layer: PartAsked['layer']): void {
    for (const unit of this.how.units) { mkdirSync(`${to}${layer && `/${layer}`}/${unit}`, { recursive: true }); }
  }
  // The tiles of so much of it, told in squares from the corner of the whole; more: how many squares there are before
  // that in what they are cut from. It says how many were written.
  async cut(all: Mosaic, [layer, unit]: readonly [PartAsked['layer'], number], [x, y, w, h]: Picture['box'],
    more = 0): Promise<number> {
    const { tile, over } = TilePart.how, across = tile / unit, to = `${this.to}${layer && `/${layer}`}/${unit}`;
    // What lies under a storey of a town is seen where that has nothing.
    const clear = layer || this.plan.shapes?.town;
    let written = 0;
    for (let j = 0; j < h; j += across) {
      for (let i = 0; i < w; i += across) {
        const cut = all.tile([(i + more) * unit - over, (j + more) * unit - over], tile + 2 * over);
        if (!cut) { continue; }
        await Pictures[clear ? 'clear' : 'write'](cut, `${to}/${(x + i) / across}-${(y + j) / across}.webp`, 80);
        written++;
      }
    }
    return written;
  }
}
