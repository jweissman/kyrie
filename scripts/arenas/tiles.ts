import { mkdirSync } from 'node:fs';
import { PlanRelief, PlanStops, PointedAt, Runs, StructurePlan, type FloorPlan, type Picture,
  type Structure } from 'kyr-cartographer';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import { Arenas } from '../../src/topology/arenas/arenas';
import { Pictures } from './pictures';

// An arena written out for whoever plays in it: its sheet (<kind>.json), with all on it that can be pointed at, the
// nearest first (Pointed); and its painting in tiles of so many squares by so many (<column>-<row>.webp), the first of
// them at the corner that the sheet's box begins at. A building kept as a record can be written so too, by its file;
// it has no ways in for foes, and nowhere to start.
//   bun scripts/arenas/tiles.ts <folder> <kind, or a record's file> [points to a square] [key]
class Tiles {
  static readonly across = 10;
  // How many tiles are painted at a time, each way: what lies about them is painted too and left off.
  private static readonly many = 3;
  private constructor(private readonly plan: FloorPlan, private readonly unit: number) {}
  static cut({ wide, tall, rgba }: Picture, [x, y]: readonly [number, number], size: number): Picture {
    const [w, h] = [Math.min(size, wide - x), Math.min(size, tall - y)], out = new Uint8ClampedArray(w * h * 4);
    for (let j = 0; j < h; j++) { const at = ((y + j) * wide + x) * 4; out.set(rgba.subarray(at, at + w * 4), j * w * 4); }
    return { wide: w, tall: h, rgba: out, box: [0, 0, 0, 0] };
  }
  static async write(folder: string, what: string, [unit, key]: readonly [number, string]): Promise<void> {
    const { plan, kind, sheet } = what.endsWith('.json') ? await this.kept(what) : this.arena(what, key);
    const to = `${folder}/${kind}`;
    mkdirSync(to, { recursive: true });
    await Bun.write(`${to}.json`, JSON.stringify({ ...sheet, pointed: PointedAt.all(plan),
      picture: { unit, across: this.across } }));
    await new Tiles(plan, unit).painted(to);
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
  private async painted(to: string): Promise<void> {
    const { plan, unit } = this, [left, top, wide, tall] = PlanRelief.box(plan), { across, many } = Tiles, by = across * many;
    for (let y = 0; y < tall; y += by) {
      for (let x = 0; x < wide; x += by) {
        const box = [left + x, top + y, Math.min(by, wide - x), Math.min(by, tall - y)] as const;
        const part = ArenaSheets.painted(plan, unit, box);
        for (let j = 0; j * across * unit < part.tall; j++) {
          for (let i = 0; i * across * unit < part.wide; i++) {
            const tile = Tiles.cut(part, [i * across * unit, j * across * unit], across * unit);
            await Pictures.write(tile, `${to}/${x / across + i}-${y / across + j}.webp`, 80);
          }
        }
      }
    }
  }
}
const [folder = '.', what = 'great-hall', unit = '48', key = 'one'] = process.argv.slice(2);
await Tiles.write(folder, what, [Number(unit), key]);
