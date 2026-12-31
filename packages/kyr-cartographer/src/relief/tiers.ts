import type { Point } from '../plan-types';
import { Scan } from '../scan';
import { Coarse } from './coarse';
import type { Colour } from './brush';
import { Field } from './field';
import { Grain } from './grain';
import type { Land } from './land';
import type { Sheet } from './sheet';

// Raised ground, one step of it upon another: the top of each in its own stones, and lighter the higher it is; its
// front seen below it, in courses; and its shadow on the steps below it.
export class Tiers {
  private readonly rows: { fine: Float32Array; mid: Float32Array; great: Float32Array };
  // Which tier each point is the top of, counted from 1.
  private readonly on: Uint8Array;
  // How far down the page the front of each is seen, in points.
  private readonly deep: number[];
  private constructor(private readonly sheet: Sheet, private readonly land: Land) {
    const { wide, tall, unit, from: { left, top }, plan: { shapes } } = sheet, tiers = shapes?.tiers ?? [];
    this.rows = { fine: sheet.row(), mid: sheet.row(), great: sheet.row() }; this.on = new Uint8Array(wide * tall);
    // One is as high over the last as it is lifted over it; and the lowest over the land as the next is over it.
    this.deep = [0, ...tiers.map(({ lift }, i) => Math.round(1.4 * unit
      * Math.max(0.2, i ? lift - tiers[i - 1]!.lift : (tiers[1]?.lift ?? 1) - lift)))];
    for (const [i, { outline, lift }] of tiers.entries()) {
      Scan.each(outline.map(([x, y]): Point => [(x - left) * unit, (y - lift - top) * unit]), [wide, tall],
        (from, to) => { this.on.fill(i + 1, from, to); });
    }
  }
  // Laid on a picture of the land.
  static of(sheet: Sheet, land: Land): void { if (sheet.plan.shapes?.tiers?.length) { new Tiers(sheet, land).lay(); } }
  private lay(): void {
    const { sheet, sheet: { wide, tall, unit }, land: { rgb, solid }, rows, on, deep } = this;
    const dark = new Coarse(this.shadow().blurred(1), unit / 4, wide), lip = Math.max(2, Math.floor(unit / 6));
    const [fine, mid, great] = [Grain.of(unit / 3, 25), Grain.of(unit / 2, 26), Grain.of(unit * 2, 27)];
    // The tier whose front is come down over in each column, and how far.
    const of = new Uint8Array(wide), since = new Int32Array(wide);
    for (let y = 0, s = 0; y < tall; y++) {
      sheet.grain(fine, y, rows.fine); sheet.grain(mid, y, rows.mid); sheet.grain(great, y, rows.great);
      const by = dark.read(y);
      for (let x = 0; x < wide; x++, s++) {
        const own = on[s]!, shade = 1 - 0.6 * by[x]!;
        if (own >= of[x]!) { of[x] = own; since[x] = 0; } else if (++since[x]! > deep[of[x]!]!) { of[x] = own; }
        if (of[x]! > own) { solid[s] = 1; this.face(s * 3, x, since[x]!, of[x]!); }
        else if (own) {
          const edge = (on[s + wide * lip] ?? 0) < own || (x >= lip ? on[s - lip]! : 0) < own;
          solid[s] = 1; this.stone(s * 3, x, y, { own, lit: (edge ? 1.45 : 1) * shade });
        } else if (shade < 1) { for (let k = 0; k < 3; k++) { rgb[s * 3 + k]! *= shade; } }
      }
    }
  }
  // Where one that is higher keeps the light off, drawn small.
  private shadow(): Field {
    const { on, deep, sheet: { wide, tall, unit, from: { across, down } } } = this,
      out = new Field(across * 4, down * 4);
    for (let j = 0, s = 0; j < out.tall; j++) {
      for (let i = 0; i < out.wide; i++, s++) {
        const x = Math.floor((i + 0.5) * unit / 4), y = Math.floor((j + 0.5) * unit / 4), own = on[y * wide + x]!;
        for (let k = own + 1; k < deep.length; k++) {
          const u = x - Math.round(0.9 * unit), v = y - deep[k]! - Math.round(0.4 * unit);
          if (u >= 0 && v >= 0 && v < tall && on[v * wide + u]! >= k) { out.at[s] = 1; break; }
        }
      }
    }
    return out;
  }
  private put(p: number, colour: Colour, tone: number): void {
    const { rgb } = this.land;
    rgb[p] = colour[0] * tone; rgb[p + 1] = colour[1] * tone; rgb[p + 2] = colour[2] * tone;
  }
  private stone(p: number, x: number, y: number, { own, lit }: { own: number; lit: number }): void {
    const { rows: { fine, mid, great }, sheet: { unit, stone: { rock } } } = this;
    const [ox, oy] = this.sheet.off, row = Math.floor((y + oy) / unit), thin = Math.max(1, unit / 18);
    const joint = y % unit < thin || (x + ox + row * Math.floor(unit * 0.7)) % Math.floor(unit * 1.5) < thin ? 0.8 : 1;
    const worn = 0.88 + 0.2 * Math.min(1, Math.max(0, (great[x]! * 0.6 + mid[x]! * 0.4 - 0.5) * 3 + 0.5));
    this.put(p, rock, (0.4 + 0.1 * own) * joint * lit * worn * (0.85 + 0.3 * fine[x]!));
  }
  private face(p: number, x: number, z: number, own: number): void {
    const { rows: { fine }, deep, sheet: { unit, stone: { face } } } = this;
    const course = Math.max(3, Math.floor(unit * 0.4)), lay = Math.floor((z - 1) / course);
    const along = x + this.sheet.off[0] + lay * Math.floor(unit * 0.6);
    const joint = (z - 1) % course === 0
      || along % Math.floor(unit * 1.2) < Math.max(1, unit / 18) ? 0.7 : 1;
    this.put(p, face, (0.38 + 0.07 * own) * joint * (1 - 0.35 * z / deep[own]!) * (0.85 + 0.3 * fine[x]!));
  }
}
