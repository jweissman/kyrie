import { Chance } from '../chance';
import type { Lying } from '../plan-types';
import type { Brush, Colour } from './brush';
import { Coarse } from './coarse';
import { Field } from './field';
import { Grain } from './grain';
import type { Sheet } from './sheet';

interface Flag { tone: number; left: boolean; top: boolean; lying: Lying; gone: readonly boolean[] }

// What the floor is made of, before any light falls on it: flags of one square, or two, or four, with the joints
// between; the bed they lay in where they are gone; bare rock; water. Red, green and blue, for every point.
export class FloorStone {
  private static readonly hand = new Chance('flags');
  private static readonly bare: Flag = { tone: 1, left: false, top: false, lying: '',
    gone: [false, false, false, false] };
  private static readonly earth: readonly [Colour, Colour] = [[50, 39, 29], [92, 74, 52]];
  readonly rgb: Float32Array;
  private readonly flags: Flag[];
  private readonly rows: Record<'fine' | 'wide' | 'edge' | 'mid', Float32Array>;
  private constructor(private readonly sheet: Sheet) {
    this.rgb = new Float32Array(sheet.wide * sheet.tall * 3);
    this.rows = { fine: sheet.row(), wide: sheet.row(), edge: sheet.row(), mid: sheet.row() };
    const { across, down } = sheet.from;
    this.flags = Array.from({ length: across * down }, (_, i) => this.flag(i % across, Math.floor(i / across)));
  }
  static of(sheet: Sheet, lies: Brush): Float32Array {
    const stone = new FloorStone(sheet);
    stone.laid();
    if (sheet.plan.floor.includes('water')) { stone.water(); }
    stone.over(lies);
    return stone.rgb;
  }
  // Which flag a square is part of. They are laid two squares by two, each such bed cut in its own way, so that a flag
  // is the same whatever lies about it.
  private static piece(x: number, y: number): string {
    const j = Math.floor(y / 2), i = Math.floor((x + (j & 1)) / 2), how = this.hand.at(i, j, 1);
    const [u, v] = [(x + (j & 1)) & 1, y & 1];
    return how < 0.18 ? `${i} ${j}` : how < 0.42 ? `${i} ${j} ${v}` : how < 0.66 ? `${i} ${j} . ${u}`
      : `${i} ${j} ${v} ${u}`;
  }
  private flag(i: number, j: number): Flag {
    const { sheet } = this, { plan, from } = sheet, s = sheet.square(i, j);
    if (s < 0) { return FloorStone.bare; }
    const x = i + from.left - plan.from[0], y = j + from.top - plan.from[1], own = FloorStone.piece(x, y);
    const [a, b] = own.split(' ').map(Number), missing = plan.floor[s] === 'missing';
    const gone = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([dx, dy]) => {
      const n = sheet.square(i + dx!, j + dy!);
      return n >= 0 && plan.floor[n] === 'missing';
    });
    return { tone: 0.9 + 0.2 * FloorStone.hand.at(a! * 7 + own.length, b! * 5 + own.charCodeAt(own.length - 1), 2),
      left: own !== FloorStone.piece(x - 1, y), top: own !== FloorStone.piece(x, y - 1),
        lying: missing ? 'missing' : plan.floor[s]!, gone };
  }
  private laid(): void {
    const { sheet, rows } = this, { unit, wide, tall, cave, open } = sheet, u = unit;
    const [fine, great, edge, mid] = [Grain.of(u / 4, 3), Grain.of(u * (cave ? 2 : 3), 4), Grain.of(u / 6, 5),
      Grain.of(u / 2, 6)];
    for (let y = 0; y < tall; y++) {
      fine.read(y, rows.fine); great.read(y, rows.wide); edge.read(y, rows.edge); mid.read(y, rows.mid);
      const row = Math.floor(y / u) * sheet.from.across;
      for (let x = 0, s = y * wide; x < wide; x++, s++) {
        if (open.at[s]! < 0.004) { continue; }
        this.point(s * 3, x, [x % u, y % u], this.flags[row + Math.floor(x / u)] ?? FloorStone.bare);
      }
    }
  }
  private point(p: number, x: number, [u, v]: readonly [number, number], flag: Flag): void {
    const { rgb, rows, sheet: { unit, cave, stone: { floor } } } = this, fine = rows.fine[x]!, great = rows.wide[x]!;
    let tone: number;
    if (cave) { tone = 0.72 + 0.34 * great + 0.2 * rows.mid[x]! + 0.12 * (fine - 0.5); }
    else {
      const joint = Math.max(1, Math.round(unit / 24)), at = Math.min(flag.left ? u : unit, flag.top ? v : unit);
      tone = flag.tone * (0.86 + 0.16 * fine + 0.12 * great) * (at < joint ? 0.7 : at < joint * 2 ? 1.07 : 1);
    }
    if (flag.lying === 'worn' && !cave) { tone *= 1.08; }
    const [r, g, b] = floor;
    rgb[p] = r * tone; rgb[p + 1] = g * tone; rgb[p + 2] = b * tone;
    if (flag.lying === 'missing') { this.bed(p, x, [u / unit, v / unit], flag); }
  }
  // Where the flags are gone: the bed they lay in, a little lower than the floor, its edge ragged and a shadow in it.
  private bed(p: number, x: number, [u, v]: readonly [number, number], { gone }: Flag): void {
    const { rgb, rows, sheet: { cave } } = this, [lo, hi] = FloorStone.earth;
    const [e, f, w, n] = [gone[0] ? 1 : 1 - u, gone[1] ? 1 : 1 - v, gone[2] ? 1 : u, gone[3] ? 1 : v];
    const ragged = Math.min(e, f, w, n) + (rows.fine[x]! - 0.5) * (cave ? 0.5 : 0.3) - 0.07,
      much = Math.min(1, Math.max(0, ragged * 14));
    const tone = Math.min(1, Math.max(0, 0.18 + 0.4 * rows.wide[x]! + 0.4 * (rows.mid[x]! - 0.5) + 0.42
      * (rows.edge[x]! - 0.5)));
    const lip = 1 - 0.6 * Math.max(0, 1 - Math.min(n, w * 1.4) / 0.2);
    for (let i = 0; i < 3; i++) {
      const bed = (lo[i]! + (hi[i]! - lo[i]!) * tone) * lip;
      rgb[p + i] = rgb[p + i]! * (1 - much) * (1 + (much ? 0.2 : 0)) + bed * much;
    }
  }
  private water(): void {
    const { sheet, rgb, rows } = this, { unit, wide, tall, open, plan, from } = sheet, q = 4;
    const low = new Field(from.across * q, from.down * q);
    for (let s = 0; s < low.at.length; s++) {
      const n = sheet.square(Math.floor(s % low.wide / q), Math.floor(s / low.wide / q));
      low.at[s] = n >= 0 && plan.floor[n] === 'water' ? 1 : 0;
    }
    // The rows of it there is water within a square of.
    const wet = Array.from({ length: low.tall }, (_, j) => low.at.subarray(Math.max(0, j - q) * low.wide,
      (j + q + 1) * low.wide).includes(1));
    const edge = new Coarse(low.blurred(q * 0.45), unit / q, wide),
      depth = new Coarse(low.blurred(q * 0.9), unit / q, wide);
    const [wave, ragged] = [Grain.of(unit / 2, 7), Grain.of(unit, 8)];
    for (let y = 0; y < tall; y++) {
      if (!wet[Math.floor(y / unit * q)]) { continue; }
      const at = edge.read(y), deep = depth.read(y);
      wave.read(y, rows.mid); ragged.read(y, rows.wide);
      for (let x = 0, s = y * wide; x < wide; x++, s++) {
        if (at[x]! < 0.2 || !open.at[s]) { continue; }
        const much = Math.min(1, Math.max(0, (at[x]! - 0.5 + (rows.wide[x]! - 0.5) * 0.25) * 6 + 0.5));
        const d = Math.min(1, Math.max(0, deep[x]! * 1.6 - 0.5)),
          ripple = Math.abs(rows.mid[x]! - 0.5) < 0.03 ? 1.25 : 1;
        const rim = Math.max(0, 1 - Math.abs(much - 0.5) * 2.4);
        rgb[s * 3] = rgb[s * 3]! * (1 - much) + (66 - 44 * d) * ripple * much + rim * 34;
        rgb[s * 3 + 1] = rgb[s * 3 + 1]! * (1 - much) + (96 - 50 * d) * ripple * much + rim * 42;
        rgb[s * 3 + 2] = rgb[s * 3 + 2]! * (1 - much) + (96 - 42 * d) * ripple * much + rim * 38;
      }
    }
  }
  // What lies flat on it.
  private over({ paint }: Brush): void {
    const { rgb } = this;
    for (let p = 3, s = 0; p < paint.length; p += 4, s += 3) {
      const much = paint[p]!;
      if (much > 0) { for (let i = 0; i < 3; i++) { rgb[s + i] = rgb[s + i]! * (1 - much) + paint[p - 3 + i]! * much;
        } }
    }
  }
}
