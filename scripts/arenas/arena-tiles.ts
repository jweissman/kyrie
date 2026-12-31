import { Worker } from 'node:worker_threads';
import { PlanRelief, PlanStops, PointedAt, Runs, StructurePlan, type Structure } from 'kyr-cartographer';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import { Arenas } from '../../src/topology/arenas/arenas';
import { Mosaic } from './mosaic';
import { TilePart, type Painted } from './tile-part';

type At = readonly [x: number, y: number];
interface Done { at: At; wide: number; tall: number; rgba: Uint8ClampedArray<ArrayBuffer> }

// An arena written out for whoever plays in it: its sheet (<kind>.json), with all on it that can be pointed at, the
// nearest first (Pointed); and its painting at three sizes in tiles (<kind>/<points to a square>/<column>-<row>.webp),
// the first of them at the corner that the sheet's box begins at, each of so many points and a few more on every side.
// A building kept as a record can be written so too, by its file; it has no ways in for foes, and nowhere to start.
export class ArenaTiles {
  // hands: how many paint at once; each needs near a gigabyte.
  static async write(folder: string, what: string, key: string, hands = 4): Promise<void> {
    const { kind, sheet } = what.endsWith('.json') ? await this.kept(what) : this.arena(what, key);
    const from = performance.now(), written = await this.painted({ what, key, to: `${folder}/${kind}` }, hands);
    await Bun.write(`${folder}/${kind}.json`, JSON.stringify({ ...sheet, picture: TilePart.how }));
    console.log(`${folder}/${kind}: ${written} tiles in ${Math.round((performance.now() - from) / 1000)} s`);
  }
  private static arena(kind: string, key: string): { kind: string; sheet: object } {
    const arena = Arenas.of(kind, key);
    return { kind, sheet: { ...ArenaSheets.of(arena), pointed: PointedAt.all(ArenaSheets.plan(arena)) } };
  }
  private static async kept(file: string): Promise<{ kind: string; sheet: object }> {
    const record = await Bun.file(file).json() as Structure, plan = StructurePlan.of(record);
    const { step, bolt, fine } = PlanStops.of(plan), { id, kind, principle, size: [wide, tall] } = record;
    return { kind: id, sheet: { kind: id, name: kind, asks: principle, wide, tall, fine, step: Runs.of(step),
      bolt: Runs.of(bolt), box: PlanRelief.box(plan), pointed: PointedAt.all(plan) } };
  }
  // Painted once, a part at a time, at the largest size, and made smaller from that, so that the three are one picture.
  private static async painted(asked: Painted, hands: number): Promise<number> {
    const all = await TilePart.of(asked), [, , wide, tall] = all.box, { by, most, how: { units, tile } } = TilePart;
    const half = most / 2, whole = new Mosaic(wide * half, tall * half), left: At[] = [];
    for (let y = 0; y < tall; y += by) { for (let x = 0; x < wide; x += by) { left.push([x, y]); } }
    await Promise.all(Array.from({ length: Math.min(hands, left.length) }, () => this.hand(asked, left,
      ({ at: [x, y], wide: w, tall: h, rgba }) => {
        whole.put(new Mosaic(w, h, rgba), [x * half, y * half], [half, half, by * half, by * half]);
      })));
    await all.cut(whole, half, [0, 0, wide, tall]);
    await all.cut(whole.half(), half / 2, [0, 0, wide, tall]);
    return units.reduce((n, unit) => n + Math.ceil(wide * unit / tile) * Math.ceil(tall * unit / tile), 0);
  }
  // One that paints: it takes the next part that is left, until there is none.
  private static hand(asked: Painted, left: At[], done: (part: Done) => void): Promise<void> {
    const worker = new Worker(new URL('./tile-worker.ts', import.meta.url), { workerData: asked });
    return new Promise<void>((resolve, reject) => {
      worker.on('error', reject);
      worker.on('message', (part: Done) => { done(part); this.next(worker, left, resolve); });
      this.next(worker, left, resolve);
    });
  }
  private static next(worker: Worker, left: At[], resolve: () => void): void {
    const at = left.shift();
    if (at) { worker.postMessage(at); } else { void worker.terminate(); resolve(); }
  }
}
