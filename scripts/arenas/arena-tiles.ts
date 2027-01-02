import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import { Overhead, StructurePlan, type FloorPlan, type Structure } from 'kyr-cartographer';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import type { ArenaSheet } from '../../src/topology/arenas/arena-types';
import { ArenaBook } from './arena-book';
import { LooseTiles } from './loose-tiles';
import { Mosaic } from './mosaic';
import { Opened } from './opened';
import { Pictures } from './pictures';
import { SeenBelow } from './seen-below';
import { TileHands } from './tile-hands';
import { TilePart, type Painted, type PartAsked } from './tile-part';

interface Done extends PartAsked { wide: number; tall: number; rgba: Uint8ClampedArray<ArrayBuffer> }

// An arena written out for whoever plays in it: its sheet (<kind>.json); its painting at three sizes in tiles
// (<kind>/<points to a square>/<column>-<row>.webp), the first of them at the corner that the sheet's box begins at,
// each of so many points and a few more on every side; so with each layer of what is over the floor
// (<kind>/<layer>/...), of which only those tiles are written that have anything on them; and what is loose on it
// (LooseTiles). One that a stair goes down from has a picture of the floor at its foot as it is seen from there
// (SeenBelow). A building kept as a record can be written so too, by its file; it has no ways in for foes, and nowhere
// to start.
export class ArenaTiles {
  // most: how many may paint at once, if there is the memory for so many (TileHands).
  static async write(folder: string, what: string, key: string, most = TileHands.most): Promise<void> {
    const { plan, sheet } = what.endsWith('.json') ? await this.kept(what) : this.arena(what, key), { kind } = sheet;
    const from = performance.now(), over = Overhead.of(plan), to = `${folder}/${kind}`;
    // No flat picture shows ground that rises and falls: it is seen in solids alone.
    if (sheet.storeyed?.ground) {
      mkdirSync(to, { recursive: true });
      await Bun.write(`${folder}/${kind}.json`, JSON.stringify({ ...sheet, picture: { ...TilePart.how, tiles: [] } }));
      return;
    }
    // Tiles of a floor that was here before are not left among its own.
    rmSync(to, { recursive: true, force: true });
    const hands = TileHands.of(most);
    const mosaic = await this.painted({ what, key, to }, hands, ['', ...over.some(o => o.layers) ? Overhead.layers : []]);
    const overhead = await Promise.all(over.map(async ({ layers, piece, ...one }, i) => ({ ...one,
      ...layers && { layers: layers.map(layer => ({ path: `/${layer}`, tiles: this.written(`${to}/${layer}`) })) },
      ...piece && { piece: { box: piece, ...await this.piece(plan, one.of, `/arch-${i}`, to) } } })));
    const below = await SeenBelow.write({ ...sheet, plan }, { mosaic, box: sheet.box }, to), tiles = this.written(to);
    const opened = await Opened.write(plan, sheet, to);
    await Bun.write(`${folder}/${kind}.json`, JSON.stringify({ ...sheet, picture: { ...TilePart.how,
      ...tiles.length < this.most(sheet.box) && { tiles } }, ...below && { below },
      ...await LooseTiles.write(plan, folder, kind), ...overhead.length && { overhead },
      ...opened.length && { opened } }));
    console.log(`${to}: ${tiles.length} tiles in ${Math.round((performance.now() - from) / 1000)} s by ${hands} at once`);
  }
  // What is over the floor and small enough to be one picture, at each size (<kind>/<path>/<points to a square>.webp).
  private static async piece(plan: FloorPlan, of: string, path: string, to: string): Promise<{ path: string;
    units: readonly number[] }> {
    const { units } = TilePart.how;
    for (const unit of units) { await Pictures.clear(Overhead.piece(plan, of, unit), `${to}${path}/${unit}.webp`, 84); }
    return { path, units };
  }
  // How many tiles there are when there is something on each of them: a floor with a court out at one side has fewer.
  private static most([, , wide, tall]: ArenaSheet['box']): number {
    const { units, tile } = TilePart.how;
    return units.reduce((n, unit) => n + Math.ceil(wide * unit / tile) * Math.ceil(tall * unit / tile), 0);
  }
  // The names of all the tiles in a folder, by their size.
  private static written(folder: string): string[] {
    return TilePart.how.units.flatMap(unit => readdirSync(`${folder}/${unit}`)
      .map(file => `${unit}/${file.replace('.webp', '')}`));
  }
  private static arena(kind: string, key: string): { plan: FloorPlan; sheet: ArenaSheet } {
    const laid = ArenaBook.all.laid(kind, key);
    return { plan: laid.plan, sheet: ArenaSheets.sheet(laid) };
  }
  private static async kept(file: string): Promise<{ plan: FloorPlan; sheet: ArenaSheet }> {
    const record = await Bun.file(file).json() as Structure, plan = StructurePlan.of(record), { id, kind } = record;
    return { plan, sheet: ArenaSheets.sheet({ key: id, kind: id, name: kind, asks: record.principle, plan, spawns: [],
      start: [0, 0] }) };
  }
  // Painted once, a part at a time, at the largest size, and made smaller from that, so that the three are one picture:
  // the smallest, which is given back, is put together here, and each part is cut at the others where it is painted.
  private static async painted(asked: Painted, hands: number, layers: readonly PartAsked['layer'][]): Promise<Mosaic> {
    const all = await TilePart.of(asked), [, , wide, tall] = all.box, { by, most } = TilePart, small = most / 4;
    const whole = new Map<PartAsked['layer'], Mosaic>(), left: PartAsked[] = [];
    // What is over the floor comes last, since a tree is grown for it by every hand that paints it.
    for (const layer of layers) {
      TilePart.folders(asked.to, layer);
      for (let y = 0; y < tall; y += by) { for (let x = 0; x < wide; x += by) { left.push({ at: [x, y], layer }); } }
    }
    await Promise.all(Array.from({ length: Math.min(hands, left.length) }, () => this.hand(asked, left,
      ({ at: [x, y], layer, wide: w, tall: h, rgba }) => {
        if (!w) { return; }
        if (!whole.has(layer)) { whole.set(layer, new Mosaic(wide * small, tall * small)); }
        whole.get(layer)!.put(new Mosaic(w, h, rgba), [x * small, y * small], [small, small, by * small, by * small]);
      })));
    for (const [layer, mosaic] of whole) { await all.cut(mosaic, [layer, small], [0, 0, wide, tall]); }
    return whole.get('')!;
  }
  // One that paints: it takes the next part that is left, until there is none.
  private static hand(asked: Painted, left: PartAsked[], done: (part: Done) => void): Promise<void> {
    const worker = new Worker(new URL('./tile-worker.ts', import.meta.url), { workerData: asked, smol: true } as WorkerOptions);
    return new Promise<void>((resolve, reject) => {
      worker.on('error', reject);
      worker.on('message', (part: Done) => { done(part); this.next(worker, left, resolve); });
      this.next(worker, left, resolve);
    });
  }
  private static next(worker: Worker, left: PartAsked[], resolve: () => void): void {
    const at = left.shift();
    if (at) { worker.postMessage(at); } else { void worker.terminate(); resolve(); }
  }
}
