import { Coarse } from './coarse';
import { Field } from './field';
import type { Sheet } from './sheet';

// How high the walls stand over the floor, in points: those behind a room and beside it whole, those before it cut low
// so that they hide nothing of it, and the one sloping down to the other.
export class Walls {
  // How thick they are and how high, in squares, and how much is left of those that are cut.
  static readonly thick = { built: 0.34, cut: 0.34, cave: 0.42 };
  static readonly tall = 1.05;
  private static readonly cut = 0.22;
  readonly high: Uint16Array;
  // Those before a room, whose faces are turned from its light.
  readonly before: Uint8Array;
  // How far each point is from the floor, in squares, as far as the rock is seen.
  readonly far: Field;
  static readonly seen = 3.2;
  constructor({ open, unit, plan, wide, tall, from }: Sheet) {
    this.far = open.far(unit * Walls.seen);
    this.high = new Uint16Array(wide * tall); this.before = new Uint8Array(wide * tall);
    const thick = Math.max(2, unit * Walls.thick[plan.made]), top = unit * Walls.tall, band = new Field(wide, tall),
      set = new Field(wide, tall);
    this.sides(open, Math.floor(thick * 2.2) + 1, Math.floor(thick) + 1);
    const deep = Uint8Array.from(this.far.at, far => far > thick ? 1 : 0);
    Walls.closed(deep, wide, Math.floor(thick * 1.4));
    for (let s = 0; s < band.at.length; s++) {
      if (this.far.at[s]! > 0 && !deep[s]) { band.at[s] = 1; set.at[s] = this.before[s] ? top * Walls.cut : top; }
    }
    const share = Walls.eased(band, unit, from), sum = Walls.eased(set, unit, from);
    for (let y = 0, s = 0; y < tall; y++) {
      const [much, all] = [share.read(y), sum.read(y)];
      for (let x = 0; x < wide; x++, s++) {
        if (!band.at[s]) { this.before[s] = 0; continue; }
        this.high[s] = Math.round(Math.min(top, Math.max(top * Walls.cut, all[x]! / (much[x]! + 0.001))));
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
    const since = new Int32Array(wide).fill(up + 1);
    for (let y = 0, s = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++, s++) {
        since[x] = at[s]! > 0.5 ? 0 : since[x]! + 1;
        this.before[s] = since[x]! > 0 && since[x]! <= up ? 1 : 0;
      }
    }
    since.fill(down + 1);
    for (let y = tall - 1, s = wide * tall - 1; y >= 0; y--) {
      for (let x = wide - 1; x >= 0; x--, s--) {
        since[x] = at[s]! > 0.5 ? 0 : since[x]! + 1;
        if (since[x]! <= down) { this.before[s] = 0; }
      }
    }
  }
}
