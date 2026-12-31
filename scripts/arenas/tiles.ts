import { mkdirSync } from 'node:fs';
import { Overhead, PlanRelief, PlanStops, PointedAt, Runs, StructurePlan, type FloorPlan, type Picture,
  type Structure } from 'kyr-cartographer';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import { Arenas } from '../../src/topology/arenas/arenas';
import { Mosaic } from './mosaic';
import { Pictures } from './pictures';

type Paint = (box: Picture['box']) => Picture;

// An arena written out for whoever plays in it: its sheet (<kind>.json), with all on it that can be pointed at, the
// nearest first (Pointed); its painting at three sizes in tiles (<kind>/<points to a square>/<column>-<row>.webp), the
// first of them at the corner that the sheet's box begins at, each of so many points and a few more on every side; and
// so with each layer of what is over the floor (<kind>/<layer>/...), of which only those tiles are written that have
// anything on them. A building kept as a record can be written so too, by its file; it has no ways in for foes, and
// nowhere to start.
//   bun scripts/arenas/tiles.ts <folder> <kind, or a record's file> [key]
class Tiles {
  static readonly how = { units: [12, 24, 48], tile: 480, over: 2 } as const;
  private static readonly most = 48;
  // How many squares are painted at a time, each way: what lies about them is painted too and left off.
  private static readonly by = 30;
  private readonly box: Picture['box'];
  private constructor(plan: FloorPlan, private readonly to: string) { this.box = PlanRelief.box(plan); }
  static async write(folder: string, what: string, key: string): Promise<void> {
    const { plan, kind, sheet } = what.endsWith('.json') ? await this.kept(what) : this.arena(what, key);
    const tiles = new Tiles(plan, `${folder}/${kind}`), overhead: object[] = [];
    await tiles.painted('', box => ArenaSheets.painted(plan, this.most, box));
    for (const { of, beneath, layers } of Overhead.of(plan)) {
      const done: object[] = [];
      for (const layer of layers) { done.push({ path: layer, tiles: await tiles.painted(`/${layer}`, box => Overhead.picture(plan, layer, this.most, box)) }); }
      overhead.push({ of, beneath, layers: done });
    }
    await Bun.write(`${folder}/${kind}.json`, JSON.stringify({ ...sheet, pointed: PointedAt.all(plan), picture: this.how,
      ...overhead.length && { overhead } }));
  }
  private static arena(kind: string, key: string): { plan: FloorPlan; kind: string; sheet: object } {
    const arena = Arenas.of(kind, key);
    return { plan: ArenaSheets.plan(arena), kind, sheet: ArenaSheets.of(arena) };
  }
  private static async kept(file: string): Promise<{ plan: FloorPlan; kind: string; sheet: object }> {
    const record = await Bun.file(file).json() as Structure, plan = StructurePlan.of(record);
    const { step, bolt, fine } = PlanStops.of(plan), { id, kind, principle, size: [wide, tall] } = record;
    return { plan, kind: id, sheet: { kind: id, name: kind, asks: principle, wide, tall, fine, step: Runs.of(step),
      bolt: Runs.of(bolt), box: PlanRelief.box(plan) } };
  }
  // Painted once, a part at a time, at the largest size, and made smaller from that, so that the three are one picture.
  private async painted(layer: string, paint: Paint): Promise<string[]> {
    const [left, top, wide, tall] = this.box, { by, most } = Tiles, half = most / 2, written: string[] = [];
    const whole = new Mosaic(wide * half, tall * half), from = performance.now();
    for (let y = 0; y < tall; y += by) {
      for (let x = 0; x < wide; x += by) {
        // A square more on every side is painted, for what a tile has over its edge.
        const { wide: w, tall: h, rgba } = paint([left + x - 1, top + y - 1, by + 2, by + 2]), part = new Mosaic(w, h, rgba);
        whole.put(part.half(), [x * half, y * half], [half, half, by * half, by * half]);
        written.push(...await this.cut(part, [layer, most], [x, y, Math.min(by, wide - x), Math.min(by, tall - y)], 1));
      }
    }
    written.push(...await this.cut(whole, [layer, half], [0, 0, wide, tall]));
    written.push(...await this.cut(whole.half(), [layer, half / 2], [0, 0, wide, tall]));
    console.log(`${this.to}${layer}: ${written.length} tiles in ${Math.round((performance.now() - from) / 1000)} s`);
    return written;
  }
  // The tiles of so much of it, told in squares from the corner of the whole; more: how many squares there are before that
  // in what they are cut from.
  private async cut(all: Mosaic, [layer, unit]: readonly [string, number], [x, y, w, h]: Picture['box'], more = 0): Promise<string[]> {
    const { tile, over } = Tiles.how, across = tile / unit, written: string[] = [];
    for (let j = 0; j < h; j += across) {
      for (let i = 0; i < w; i += across) {
        const cut = all.tile([(i + more) * unit - over, (j + more) * unit - over], tile + 2 * over), name = `${unit}/${(x + i) / across}-${(y + j) / across}`;
        if (!cut) { continue; }
        mkdirSync(`${this.to}${layer}/${unit}`, { recursive: true });
        await (layer ? Pictures.clear(cut, `${this.to}${layer}/${name}.webp`, 80) : Pictures.write(cut, `${this.to}/${name}.webp`, 80));
        written.push(name);
      }
    }
    return written;
  }
}
const [folder = '.', what = 'great-hall', key = 'one'] = process.argv.slice(2);
await Tiles.write(folder, what, key);
