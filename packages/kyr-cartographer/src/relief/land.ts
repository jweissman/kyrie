import { Ground } from '../ground';
import { PlanKnown } from '../plan-known';
import type { PlanShapes } from '../plan-types';
import type { StructureLand } from '../structure-types';
import type { Colour } from './brush';
import { Coarse } from './coarse';
import type { Field } from './field';
import { Grain } from './grain';
import type { Sheet } from './sheet';
import { Terrain } from './terrain';

// The ground of a land, the one and the other of its colours; what it blows or grows in over a floor, and how much.
interface Kind { low: Colour; high: Colour; drift: Colour; much: number }

// The land a building stands in, as far about it as it is seen, going off into the dark: a picture of its own, laid
// where the rock would be about a floor under the ground.
export class Land {
  static readonly of: Record<Exclude<StructureLand, 'under'>, Kind> = {
    desert: { low: [104, 78, 48], high: [156, 122, 78], drift: [158, 126, 82], much: 0.34 },
    forest: { low: [30, 44, 26], high: [66, 84, 42], drift: [62, 82, 40], much: 0.42 },
    snow: { low: [104, 116, 132], high: [170, 180, 190], drift: [176, 186, 196], much: 0.32 },
    ash: { low: [24, 22, 24], high: [52, 47, 47], drift: [38, 35, 36], much: 0.38 },
    shore: { low: [18, 42, 50], high: [38, 74, 78], drift: [74, 86, 72], much: 0.22 } };
  private static readonly night: Colour = [0.74, 0.76, 0.84];
  // Red, green and blue; and how much of it is seen at each point.
  readonly rgb: Float32Array;
  readonly solid: Float32Array;
  // Whether all the land about it may be seen, and not out of some doors alone.
  readonly whole: boolean;
  private readonly rows: readonly Float32Array[];
  // small: how much of the floor is open, four points to a square.
  constructor(private readonly sheet: Sheet, private readonly name: Exclude<StructureLand, 'under'>, small: Field) {
    const { wide, tall, unit, open } = sheet, u = unit;
    this.whole = !sheet.plan.shapes!.seen;
    const { rooms, shapes } = sheet.plan, wells = rooms.flatMap(r => r.wells ?? []);
    const about = sheet.coarse().with(...shapes?.tiers?.map(t => t.outline) ?? [], ...wells).field;
    about.most(small);
    const far = new Coarse(about.far(36), u / 4, wide);
    this.rgb = new Float32Array(wide * tall * 3); this.solid = new Float32Array(wide * tall);
    const grains = [Grain.of(u * 4, 17), Grain.of(u, 18), Grain.of(u / 4, 19), Grain.of(u * 0.7, 20),
      Grain.of(u * 2, 21)];
    this.rows = grains.map(() => sheet.row());
    for (let y = 0; y < tall; y++) {
      for (const [i, grain] of grains.entries()) { sheet.grain(grain, y, this.rows[i]!); }
      this.row(y, far.read(y), open.at);
    }
    if (sheet.ground || sheet.how.close) { Terrain.lay(sheet, name, [this.rgb, this.solid]); }
  }
  // One row of it. off: how far from the building each point is.
  private row(y: number, off: Float32Array, open: Float32Array): void {
    const { solid, sheet: { plan: { shapes } } } = this, seen = shapes!.seen;
    for (let x = 0, s = y * off.length; x < off.length; x++, s++) {
      const near = 1 - (off[x]! / 4 - 1) / 7;
      if (near <= 0 || (open[s]! >= 1 && !this.sheet.ground)) { continue; }
      const much = (near >= 1 ? 1 : near ** 1.35) * (seen
        ? Math.max(this.out(x, y, seen), Land.about(off[x]! / 4, shapes!.near)) : 1);
      if (much > 0) { solid[s] = much; this.point(s * 3, x, y); }
    }
  }
  // The land itself, laid where a building has no floor: before the light, which falls on it as on any floor.
  static bare(sheet: Sheet, rgb: Float32Array, land?: Land): void {
    const { ground, unit, wide, tall, stone: { air } } = sheet;
    if (!ground) { return; }
    // The sea lies beyond the shore. On the walkable side of its edge is shingle.
    const floor = !land || land.name === 'shore' ? new Float32Array(rgb.length) : land.rgb;
    if (floor !== land?.rgb) { Terrain.lay(sheet, land ? 'beach' : 'under', [floor, sheet.open.at]); }
    const near = new Coarse(ground, unit / 4, wide), ragged = Grain.of(unit * 0.8, 29), row = sheet.row();
    for (let y = 0, s = 0; y < tall; y++) {
      const by = near.read(y);
      sheet.grain(ragged, y, row);
      for (let x = 0; x < wide; x++, s++) {
        const much = Math.min(1, Math.max(0, (by[x]! - 0.5 + (row[x]! - 0.5) * 0.5) * 7 + 0.5));
        if (by[x]! < 0.02 || much <= 0) { continue; }
        for (let i = 0; i < 3; i++) {
          rgb[s * 3 + i] = rgb[s * 3 + i]! * (1 - much) + floor[s * 3 + i]! / air[i]! * much;
        }
      }
    }
  }
  // How much is seen so far from a room that is known: all of it by the wall, and less and less.
  private static about(off: number, near = 0): number {
    return near > 1 ? Math.min(1, Math.max(0, (near - off) / (near * 0.7))) : 0;
  }
  // How much of a point is seen out of any of some doors.
  private out(x: number, y: number, seen: NonNullable<PlanShapes['seen']>): number {
    const { unit, from: { left, top } } = this.sheet;
    let most = 0;
    for (const { at, side } of seen) {
      const u = x / unit + left - at[0], v = y / unit + top - at[1], on = u * Ground.dx[side] + v * Ground.dy[side];
      most = Math.max(most,
        Math.min(1, Math.max(0, on + 0.6) / 2, 1.4 * Math.max(0, 1 - Math.hypot(u, v) / PlanKnown.land)));
    }
    return most;
  }
  // How much light there is on what stands on it: as little as on the ground itself.
  light(s: number): number {
    const { rgb } = this;
    return Math.min(1, 0.1 + (rgb[s * 3]! + rgb[s * 3 + 1]! + rgb[s * 3 + 2]!) / 640);
  }
  private point(p: number, x: number, y: number): void {
    const { rows: [great, mid, fine, clump, broad], name, rgb, sheet: { unit, off } } = this;
    const { low, high } = Land.of[name];
    let n = great![x]! * 0.5 + mid![x]! * 0.3 + fine![x]! * 0.2, by = 1, hot = 0;
    if (name === 'desert') {
      const on = y + off[1] + (x + off[0]) * 0.35 + broad![x]! * unit * 9;
      n = n * 0.7 + 0.3 * (0.5 + 0.5 * Math.sin(on * 2 * Math.PI / (unit * 1.1)));
    }
    if (name === 'forest') { by = 0.62 + 0.72 * clump![x]!; }
    if (name === 'shore' && Math.abs(broad![x]! - 0.5) < 0.02) { by = 1.5; }
    if (name === 'ash') { hot = Math.abs(broad![x]! * 0.7 + clump![x]! * 0.3 - 0.5); }
    const t = Math.min(1, Math.max(0, n * 1.3 - 0.15)) , { night } = Land;
    for (let i = 0; i < 3; i++) { rgb[p + i] = (low[i]! + (high[i]! - low[i]!) * t) * by * night[i]!; }
    if (name !== 'ash' || hot > 0.075) { return; }
    // Where the ground is cracked, what is under it shows.
    const glow = Math.max(0, 1 - hot / 0.02), about = (1 - hot / 0.075) ** 2;
    rgb[p] = rgb[p]! + 255 * glow + 90 * about; rgb[p + 1] = rgb[p + 1]! + 120 * glow + 26 * about;
    rgb[p + 2] = rgb[p + 2]! + 40 * glow + 8 * about;
  }
  // What a land has blown or grown in over the floors of a building, most of it by the walls: little where it is kept,
  // and more the more of it has fallen.
  static drift(sheet: Sheet, rgb: Float32Array, small: Field): void {
    const land = sheet.plan.shapes?.land ?? 'under';
    if (land === 'under' || sheet.ground) { return; }
    const { unit, wide, tall, open, wall: { worn } } = sheet, { drift, much } = this.of[land];
    const share = much * Math.min(1.15, 0.72 + 0.7 * worn), near = new Coarse(small.blurred(2.8), unit / 4, wide);
    const grains = [Grain.of(unit * 2, 22), Grain.of(unit / 2, 23), Grain.of(unit / 4, 24)],
      rows = grains.map(() => sheet.row());
    for (let y = 0, s = 0; y < tall; y++) {
      for (const [i, grain] of grains.entries()) { sheet.grain(grain, y, rows[i]!); }
      const by = near.read(y);
      for (let x = 0; x < wide; x++, s++) {
        if (!open.at[s]) { continue; }
        const n = rows[0]![x]! * 0.6 + rows[1]![x]! * 0.4 + 0.5 * (1 - by[x]!) - 0.12;
        const over = Math.min(1, (n - 1 + share * 0.9) * 5) * 0.8;
        if (over <= 0) { continue; }
        const tone = (0.72 + 0.4 * rows[2]![x]!) * over;
        for (let i = 0; i < 3; i++) { rgb[s * 3 + i] = rgb[s * 3 + i]! * (1 - over) + drift[i]! * tone; }
      }
    }
  }
}
