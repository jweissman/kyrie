import { readdirSync, rmSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import { Overhead, StructurePlan, type FloorPlan, type Structure } from 'kyr-cartographer';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import type { ArenaSheet } from '../../src/topology/arenas/arena-types';
import { ArenaBook } from './arena-book';
import { LooseTiles } from './loose-tiles';
import { Mosaic } from './mosaic';
import { SeenBelow } from './seen-below';
import { TilePart, type Painted, type PartAsked } from './tile-part';

interface Done extends PartAsked { wide: number; tall: number; rgba: Uint8ClampedArray<ArrayBuffer> }

// An arena written out for whoever plays in it: its sheet (<kind>.json); its painting at three sizes in tiles
// (<kind>/<points to a square>/<column>-<row>.webp), the first of them at the corner that the sheet's box begins at,
// each of so many points and a few more on every side; so with each layer of what is over the floor
// (<kind>/<layer>/...), of which only those tiles are written that have anything on them; and what is loose on it
// (LooseTiles). One that a stair goes up from has a picture of how it is seen from over it (SeenBelow). A building kept
// as a record can be written so too, by its file; it has no ways in for foes, and nowhere to start.
export class ArenaTiles {
  // hands: how many paint at once; each needs near a gigabyte.
  static async write(folder: string, what: string, key: string, hands = 4): Promise<void> {
    const { plan, sheet } = what.endsWith('.json') ? await this.kept(what) : this.arena(what, key), { kind } = sheet;
    const from = performance.now(), over = Overhead.of(plan), to = `${folder}/${kind}`;
    // Tiles of a floor that was here before are not left among its own.
    rmSync(to, { recursive: true, force: true });
    await this.painted({ what, key, to }, hands, ['', ...over.length ? Overhead.layers : []]);
    const overhead = over.map(({ layers, ...one }) => ({ ...one,
      layers: layers.map(layer => ({ path: `/${layer}`, tiles: this.written(`${to}/${layer}`) })) }));
    const below = await SeenBelow.write(plan, to);
    await Bun.write(`${folder}/${kind}.json`, JSON.stringify({ ...sheet, picture: TilePart.how, ...below && { below },
      ...await LooseTiles.write(plan, folder, kind), ...overhead.length && { overhead } }));
    console.log(`${to}: ${this.written(to).length} tiles in ${Math.round((performance.now() - from) / 1000)} s`);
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
  // Painted once, a part at a time, at the largest size, and made smaller from that, so that the three are one picture.
  private static async painted(asked: Painted, hands: number, layers: readonly PartAsked['layer'][]): Promise<void> {
    const all = await TilePart.of(asked), [, , wide, tall] = all.box, { by, most } = TilePart, half = most / 2;
    const whole = new Map(layers.map(layer => [layer, new Mosaic(wide * half, tall * half)] as const));
    const left: PartAsked[] = [];
    // What is over the floor comes last, since a tree is grown for it by every hand that paints it.
    for (const layer of layers) {
      for (let y = 0; y < tall; y += by) { for (let x = 0; x < wide; x += by) { left.push({ at: [x, y], layer }); } }
    }
    await Promise.all(Array.from({ length: Math.min(hands, left.length) }, () => this.hand(asked, left,
      ({ at: [x, y], layer, wide: w, tall: h, rgba }) => {
        if (w) {
          whole.get(layer)!.put(new Mosaic(w, h, rgba), [x * half, y * half], [half, half, by * half, by * half]);
        }
      })));
    for (const [layer, mosaic] of whole) {
      await all.cut(mosaic, [layer, half], [0, 0, wide, tall]);
      await all.cut(mosaic.half(), [layer, half / 2], [0, 0, wide, tall]);
    }
  }
  // One that paints: it takes the next part that is left, until there is none.
  private static hand(asked: Painted, left: PartAsked[], done: (part: Done) => void): Promise<void> {
    const worker = new Worker(new URL('./tile-worker.ts', import.meta.url), { workerData: asked });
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
