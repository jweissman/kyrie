import type { Point } from '../plan-types';
import { PlanWalls } from '../plan-walls';
import type { StructureMark } from '../structure-types';
import { Coarse } from './coarse';
import type { Field } from './field';
import { Grain } from './grain';
import type { Sheet } from './sheet';
import { Terrain } from './terrain';

// The ground of a court under the sky: grass, longer by the walls and worn to the earth where feet cut a corner, and
// gravel. None of it ends in a line, and what lies over another is one ground with it.
export class Turf {
  private static readonly gravel = [156, 148, 130] as const;
  private constructor(private readonly sheet: Sheet) {}
  // Whether a mark is of this, and not laid flat on a floor.
  static is({ plan: { shapes } }: Sheet, { lies, at, line }: StructureMark): boolean {
    const kept = lies === 'earth' ? !!line : (lies === 'grass' || lies === 'path') && !line;
    return kept && !!shapes?.sky?.some(s => PlanWalls.holds(s, ...this.middle(at)));
  }
  private static middle(at: readonly Point[]): Point {
    return [at.reduce((n, p) => n + p[0], 0) / at.length, at.reduce((n, p) => n + p[1], 0) / at.length];
  }
  static lay(sheet: Sheet, rgb: Float32Array): void {
    if (sheet.plan.shapes?.marks.some(m => this.is(sheet, m))) { new Turf(sheet).laid(rgb); }
  }
  private where(kind: 'grass' | 'path'): Coarse {
    const { sheet } = this, marks = sheet.plan.shapes!.marks.filter(m => m.lies === kind && Turf.is(sheet, m));
    const paved = sheet.plan.shapes!.marks.filter(m => m.lies === 'slabs');
    const field: Field = sheet.coarse().with(...marks.map(m => m.at)).without(...paved.map(m => m.at)).field
      .blurred(1, 1);
    return new Coarse(field, sheet.unit / 4, sheet.wide);
  }
  private laid(rgb: Float32Array): void {
    const { sheet, sheet: { wide, tall, unit, open } } = this, { gravel } = Turf;
    const [grass, path] = [this.where('grass'), this.where('path')];
    const land = new Float32Array(rgb.length), solid = new Float32Array(wide * tall);
    const [l, t, r, f] = sheet.near;
    for (let y = t; y < f; y++) {
      const row = grass.read(y);
      for (let x = l, s = y * wide + l; x < r; x++, s++) { if (row[x]) { solid[s] = open.at[s]!; } }
    }
    Terrain.lay(sheet, 'forest', [land, solid]);
    const grains = [Grain.of(unit * 2.2, 27), Grain.of(unit * 0.5, 28), Grain.of(Math.max(1.5, unit * 0.09), 29),
      Grain.of(unit * 1.6, 30)];
    const rows = [sheet.row(), sheet.row(), sheet.row(), sheet.row()] as const;
    for (let y = 0, s = 0; y < tall; y++) {
      grass.read(y); path.read(y);
      for (const [i, grain] of grains.entries()) { sheet.grain(grain, y, rows[i]!); }
      for (let x = 0; x < wide; x++, s++) {
        if (!open.at[s]) { continue; }
        const off = (rows[0][x]! - 0.5) * 0.75 + (rows[1][x]! - 0.5) * 0.45;
        const green = Turf.edge(grass.row[x]!, off * 0.5), stone = Turf.edge(path.row[x]!, off);
        if (!green && !stone) { continue; }
        const tone = 0.62 + 0.46 * rows[2][x]! + 0.22 * rows[3][x]!;
        for (let k = 0, p = s * 3; k < 3; k++, p++) {
          const was = rgb[p]! + (land[p]! / Terrain.night[k as 0] * 1.65 - rgb[p]!) * green;
          rgb[p] = was + (gravel[k as 0] * tone - was) * stone;
        }
      }
    }
  }
  // It wanders only where there is some of it: off alone, which is a grain of the whole picture, lays none.
  private static edge(much: number, off: number): number {
    return Math.min(1, Math.max(0, (much + off * Math.min(1, much * 5) - 0.5) * 7 + 0.5));
  }
}
