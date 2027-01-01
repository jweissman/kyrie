import { Coarse } from './coarse';
import { Field } from './field';
import { Grain } from './grain';
import type { Point } from '../plan-types';
import { Scan } from '../scan';
import { LowWalls } from './low-walls';
import type { Sheet } from './sheet';

// How high the walls stand over the floor, in points: those behind a room and beside it whole, those before it cut low
// so that they hide nothing of it, and the one sloping down to the other.
export class Walls {
  // How far off rock is seen, in squares.
  static readonly seen = 3.2;
  // How much is left of those that are cut; and the least that is left of one that has fallen.
  static readonly cut = 0.22;
  private static readonly least = 0.1;
  readonly high: Uint16Array;
  // Those before a room, whose faces are turned from its light.
  readonly before: Uint8Array;
  // Which pier of its rooms each point is in, counted from 1, where there are any.
  readonly pier?: Uint16Array;
  // And how near its edge that is, of one: where the top of it is worn pale.
  readonly rim?: Field;
  // One so broad both ways is a stretch of thick wall that is walked on: how far each point of its top is from the
  // edge of that, in points, and no farther than a low wall about it goes.
  readonly walk?: Field;
  static readonly edge = 0.45;
  private static readonly broad = 2.3;
  // How far each point is from the floor, in points, as far as rock is seen.
  readonly far: Field;
  constructor(sheet: Sheet) {
    const { open, within, unit, wall, wide, tall, from } = sheet;
    this.far = within.far(unit * Walls.seen);
    this.high = new Uint16Array(wide * tall); this.before = new Uint8Array(wide * tall);
    const piers = this.laid(sheet, 'piers');
    if (piers.length) { this.pier = new Uint16Array(wide * tall); }
    for (const [i, line] of piers.entries()) {
      Scan.each(line, [wide, tall], (a, b) => { this.pier!.fill(i + 1, a, b); });
    }
    if (this.pier) {
      const mask = new Field(wide, tall);
      for (let s = 0; s < mask.at.length; s++) { mask.at[s] = this.pier[s] ? 1 : 0; }
      this.rim = mask.blurred(unit * 0.09);
      for (let s = 0; s < mask.at.length; s++) { this.rim.at[s] = Math.min(1, (1 - this.rim.at[s]!) * 2.2); }
    }
    const thick = Math.max(2, unit * wall.thick), top = unit * wall.tall, band = new Field(wide, tall),
      set = new Field(wide, tall);
    this.sides(within, Math.floor(thick * 2.2) + 1, Math.floor(thick) + 1);
    const low = LowWalls.of(sheet);
    this.banded(thick, top, [band.at, set.at], this.laid(sheet, 'wells'));
    const broad = piers.filter(l => Walls.across(l) >= Walls.broad * unit);
    const off = new Field(wide, tall, broad.length ? 1 : 0);
    for (const line of broad) {
      Scan.each(line, [wide, tall], (a, b) => { this.pier!.fill(0, a, b); off.at.fill(0, a, b); });
    }
    if (broad.length) { this.walk = off.far(unit * Walls.edge + 2); }
    if (low) { this.lowered(low, unit, [band.at, set.at]); }
    const share = Walls.eased(band, unit, from), sum = Walls.eased(set, unit, from);
    for (let y = 0; y < tall; y++) { this.stood(y * wide, top, [share.read(y), sum.read(y)], [band.at, open.at]); }
    this.clerestory(sheet);
    if (wall.worn || sheet.broken) { this.fallen(sheet); }
    if (this.pier && wall.pier !== wall.tall) {
      const high = Math.round(unit * wall.pier);
      for (let s = 0; s < this.pier.length; s++) { if (this.pier[s] && open.at[s]! <= 0.5) { this.high[s] = high; } }
    }
  }
  private static across(line: readonly Point[]): number {
    const [l, t, r, d] = line.reduce<[number, number, number, number]>(([left, top, right, foot], [x, y]) =>
      [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(foot, y)],
    [Infinity, Infinity, -Infinity, -Infinity]);
    return Math.min(r - l, d - t);
  }
  // What its rooms have of a kind, in points of the picture; told no finer than can be held alike wherever the picture
  // begins, so that an edge down the middle of a row of points falls to the same side of it in every part.
  private laid({ plan, unit, from }: Sheet, kind: 'piers' | 'wells'): Point[][] {
    const by = unit * 1024;
    return plan.rooms.flatMap(r => r[kind] ?? []).map(line =>
      line.map(([x, y]): Point => [Math.round((x - from.left) * by) / 1024,
        Math.round((y - from.top) * by) / 1024]));
  }
  // The back wall alone can stand to its full height. Keep doorways open and taper the stone
  // beside the glass into the ordinary wall, within the clear space checked by StructureWindows.
  private clerestory({ plan, from, unit, wide, tall: rows, wall }: Sheet): void {
    for (const w of plan.shapes?.windows ?? []) {
      if ((!w.tracery && !w.glazing) || w.side !== 3) { continue; }
      const x = (w.at[0] - from.left) * unit, y = (w.at[1] - from.top) * unit, half = w.wide * unit / 2;
      const reach = half + unit * 1.48;
      const tall = unit * (w.glazing === 'shutters' ? 2.04 : w.tracery === 'rose' ? 2.86 : 2.65);
      const left = Math.max(0, Math.floor(x - reach)), right = Math.min(x + reach, wide - 1);
      for (let j = Math.max(0, Math.floor(y - unit * wall.thick - 1)); j < Math.min(y, rows); j++) {
        for (let i = left; i <= right; i++) {
          const s = j * wide + i, high = this.high[s]!;
          if (!high || this.before[s] || high >= tall) { continue; }
          const fade = Math.min(1, (reach - Math.abs(i + 0.5 - x)) / (0.55 * unit));
          if (fade > 0) { this.high[s] = Math.round(high + (tall - high) * fade); }
        }
      }
    }
  }
  // Where there is wall, and how high it would stand if it were not eased from the one height to the other.
  // A pier is of stone all through, and stands whole.
  // wells: where there is no floor and no wall, in points of the picture.
  private banded(thick: number, top: number, [band, set]: readonly [band: Float32Array, set: Float32Array],
    wells: readonly (readonly Point[])[]): void {
    const { far: { at: far, wide }, before, pier } = this, deep = new Uint8Array(far.length);
    for (let s = 0; s < deep.length; s++) { deep[s] = far[s]! > thick ? 1 : 0; }
    Walls.closed(deep, wide, Math.floor(thick * 1.4));
    for (const line of wells) {
      Scan.each(line, [wide, deep.length / wide], (from, to) => { deep.fill(1, from, to); });
    }
    if (pier) {
      // So do the points that its edge only touches: cut low, they would take a bite out of its top.
      for (let s = 0; s < deep.length; s++) {
        if (!pier[s]) { continue; }
        deep[s] = 0; before.fill(0, Math.max(0, s - 1), s + 2); before[s - wide] = 0; before[s + wide] = 0;
      }
    }
    for (let s = 0; s < deep.length; s++) {
      if (far[s]! > 0 && !deep[s]) { band[s] = 1; set[s] = before[s] ? top * Walls.cut : top; }
    }
  }
  // Where a room's own walls are lower than the rest they stand so on every side of it; and one of no height is none.
  private lowered(low: LowWalls, unit: number, [band, set]: readonly [Float32Array, Float32Array]): void {
    const { far: { wide, tall } } = this, row = new Float32Array(wide);
    for (let y = 0, s = 0; y < tall; y++) {
      low.read(y, row);
      for (let x = 0; x < wide; x++, s++) {
        if (!band[s] || row[x] === Infinity) { continue; }
        set[s] = row[x]! * unit;
        if (!row[x]) { band[s] = 0; }
      }
    }
  }
  // One row of it as it stands.
  private stood(from: number, top: number, [much, all]: readonly [Float32Array, Float32Array],
    [band, open]: readonly [Float32Array, Float32Array]): void {
    const { high, before } = this, least = top * Walls.cut;
    for (let x = 0, s = from; x < much.length; x++, s++) {
      if (!band[s] || open[s]! > 0.5) { before[s] = 0; continue; }
      high[s] = Math.round(Math.min(top, Math.max(least, all[x]! / (much[x]! + 0.001))));
    }
  }
  // What age or an event has brought down of them. A line of stones is left everywhere: what looks open is.
  private fallen(sheet: Sheet): void {
    const { wall: { worn, tall: top }, broken, unit, wide, tall } = sheet;
    const [large, small] = [Grain.of(unit * 2.6, 15), Grain.of(unit * 0.6, 16)], { high } = this;
    const [a, b] = [new Float32Array(wide), new Float32Array(wide)], near = broken
      && new Coarse(broken, unit / 4, wide);
    const gone = worn ? 0.18 + 0.42 * worn : -1, least = Math.max(1, Math.round(unit * top * Walls.least));
    for (let y = 0, s = 0; y < tall; y++) {
      sheet.grain(large, y, a); sheet.grain(small, y, b);
      const by = near?.read(y);
      for (let x = 0; x < wide; x++, s++) {
        if (!high[s]) { continue; }
        const left = Math.min(1, Math.max(0, (a[x]! * 0.62 + b[x]! * 0.38 - gone) * 4.2))
          * (by ? 1 - Math.min(1, by[x]! * 2.4 * (0.6 + 0.8 * b[x]!)) : 1);
        high[s] = Math.max(least, Math.round(high[s]! * left));
      }
    }
  }
  // Two walls with little more than the thickness of one between them are one wall, with no slit down the middle of it.
  private static closed(deep: Uint8Array, wide: number, least: number): void {
    const run = new Int32Array(wide);
    for (let y = 0, s = 0; s < deep.length; y++) {
      for (let x = 0, along = 0; x < wide; x++, s++) {
        if (deep[s]) { along++; run[x]!++; continue; }
        if (along && along <= least && along < x) { deep.fill(0, s - along, s); }
        for (let i = run[x]! <= least && run[x]! < y ? run[x]! : 0; i > 0; i--) { deep[s - i * wide] = 0; }
        along = 0; run[x] = 0;
      }
    }
  }
  private static eased(field: Field, unit: number, { across, down }: Sheet['from']): Coarse {
    return new Coarse(field.small(unit / 4, across * 4, down * 4).blurred(1), unit / 4, field.wide);
  }
  // Which points have floor over them on the page and none under them, looked for so many points up and down.
  private sides({ at, wide, tall }: Field, up: number, down: number): void {
    const since = new Int32Array(wide).fill(up + 1), { before } = this;
    for (let y = 0, s = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++, s++) {
        since[x] = at[s]! > 0.5 ? 0 : since[x]! + 1;
        before[s] = since[x]! > 0 && since[x]! <= up ? 1 : 0;
      }
    }
    since.fill(down + 1);
    for (let y = tall - 1, s = wide * tall - 1; y >= 0; y--) {
      for (let x = wide - 1; x >= 0; x--, s--) {
        since[x] = at[s]! > 0.5 ? 0 : since[x]! + 1;
        if (since[x]! <= down) { before[s] = 0; }
      }
    }
  }
}
