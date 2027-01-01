import { Chance } from '../chance';
import type { Lying, Point } from '../plan-types';
import type { Brush, Colour } from './brush';
import { Field } from './field';
import type { Finish } from './finishes';
import { Grain } from './grain';
import { Lamplight } from './light';
import type { Wet } from './marks';
import { Land } from './land';
import type { Sheet } from './sheet';
import { Turf } from './turf';
import { Waters } from './waters';

// laid: how it is laid, where not in flags; odd: whether it is the one or the other, of what is laid by turns.
interface Flag { colour: Colour; laid?: Finish['laid']; odd: boolean; tone: number; left: boolean; top: boolean;
  lying: Lying; gone: readonly boolean[] }

// What the floor is made of, before any light falls on it: flags of one square, or two, or four, with the joints
// between; the bed they lay in where they are gone; bare rock; water. Red, green and blue, for every point.
export class FloorStone {
  private static readonly hand = new Chance('flags');
  private static readonly bare: Flag = { colour: [0, 0, 0], odd: false, tone: 1, left: false, top: false, lying: '',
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
  // land: of a building in the open, what is there where it has no floor.
  static of(sheet: Sheet, lies: Brush, wet?: Readonly<Record<Wet, Field>>, land?: Land): Float32Array {
    const stone = new FloorStone(sheet);
    stone.laid(); Land.bare(sheet, stone.rgb, land);
    Turf.lay(sheet, stone.rgb);
    if (sheet.plan.floor.includes('water')) { stone.water(); }
    for (const kind of ['water', 'lava', 'ice'] as const) {
      if (wet?.[kind].at.some(v => v > 0)) { Waters.of(sheet, stone.rgb, kind, wet[kind]); }
    }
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
  // One that is four squares by three.
  private static slab(x: number, y: number): string {
    const j = Math.floor(y / 3);
    return `${Math.floor((x + (j & 1) * 2) / 4)} ${j} s`;
  }
  // How light a place is of a paving of those, told in squares: each a little of its own, and dark at the joints, which
  // are so wide.
  static paved([x, y]: Point, wide: number): number {
    const [i, j] = [Math.floor(x), Math.floor(y)], own = this.piece(i, j);
    if ((x - i < wide && own !== this.piece(i - 1, j))
      || (y - j < wide && own !== this.piece(i, j - 1))) { return 0.66; }
    const [a, b] = own.split(' ').map(Number);
    return 0.88 + 0.22 * this.hand.at(a! * 7 + own.length, b! * 5 + own.charCodeAt(own.length - 1), 3);
  }
  private flag(i: number, j: number): Flag {
    const { sheet } = this, { plan, from } = sheet, s = sheet.square(i, j);
    if (s < 0) { return FloorStone.bare; }
    const x = i + from.left - plan.from[0], y = j + from.top - plan.from[1], paved = sheet.paved.get(s);
    const cut = paved === 'slabs' ? FloorStone.slab : FloorStone.piece, own = cut.call(FloorStone, x, y);
    const [a, b] = own.split(' ').map(Number), missing = plan.floor[s] === 'missing';
    const gone = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([dx, dy]) => {
      const n = sheet.square(i + dx!, j + dy!);
      return n >= 0 && plan.floor[n] === 'missing';
    });
    const { floor: colour, laid = paved === 'setts' ? 'small' : undefined } = sheet.finishes?.at(s)
      ?? { floor: sheet.stone.floor } as Pick<Finish, 'floor' | 'laid'>;
    const tone = 0.9 + 0.2 * FloorStone.hand.at(a! * 7 + own.length, b! * 5 + own.charCodeAt(own.length - 1), 2);
    return { colour, ...laid && { laid }, odd: (x + y) % 2 !== 0, tone,
      left: paved !== sheet.paved.get(s - 1) || own !== cut.call(FloorStone, x - 1, y),
      top: paved !== sheet.paved.get(s - plan.width) || own !== cut.call(FloorStone, x, y - 1),
      lying: missing ? 'missing' : paved === 'slabs' ? '' : plan.floor[s]!, gone };
  }
  private laid(): void {
    const { sheet, rows } = this, { unit, wide, tall, cave } = sheet, u = unit;
    const [fine, great, edge, mid] = [sheet.stoneGrain(1 / 4, 3), Grain.of(u * (cave ? 2 : 3), 4),
      sheet.stoneGrain(1 / 6, 5), sheet.stoneGrain(1 / 2, 6)];
    for (let y = 0; y < tall; y++) {
      sheet.grain(fine, y, rows.fine); sheet.grain(great, y, rows.wide); sheet.grain(edge, y, rows.edge);
      sheet.grain(mid, y, rows.mid);
      const row = Math.floor(y / u) * sheet.from.across;
      for (let x = 0; x < wide; x += u) { this.run(x, y, this.flags[row + x / u] ?? FloorStone.bare); }
    }
  }
  // One row of points of one square.
  private run(from: number, y: number, flag: Flag): void {
    const { rgb, rows: { fine, wide: great, mid },
      sheet: { wide, unit, cave, open: { at: open } } } = this, { colour: [r, g, b], laid } = flag;
    const v = y % unit, joint = Math.max(1, Math.round(unit / 24)), worn = flag.lying === 'worn' && !cave ? 1.08 : 1;
    for (let x = from, s = y * wide + from; x < from + unit; x++, s++) {
      if (open[s]! < 0.004) { continue; }
      const u = x - from, p = s * 3;
      let tone: number;
      if (cave) { tone = 0.72 + 0.34 * great[x]! + 0.2 * mid[x]! + 0.12 * (fine[x]! - 0.5); }
      else {
        const at = laid ? FloorStone.joint(laid, [u, v], unit) : Math.min(flag.left ? u : unit, flag.top ? v : unit);
        const own = laid ? this.toned(flag, [x, y], [u, v]) : flag.tone;
        tone = worn * own * (0.86 + 0.16 * fine[x]! + 0.12 * great[x]!)
          * (at < joint ? 0.7 : at < joint * 2 ? 1.07 : 1);
      }
      rgb[p] = r * tone; rgb[p + 1] = g * tone; rgb[p + 2] = b * tone;
      if (flag.lying === 'missing') { this.bed(p, x, [u / unit, v / unit], flag); }
    }
  }
  // How far a point is from the nearest joint of what is laid smaller than a square, or in patterns.
  private static joint(laid: Finish['laid'], [u, v]: readonly [number, number], unit: number): number {
    if (laid === 'chequer') { return Math.min(u, v); }
    if (laid === 'boards') { return v % (unit / 2.5); }
    const deep = unit / (laid === 'setts' ? 4 : 2), row = Math.floor(v / deep);
    if (laid === 'small') { return Math.min(v % deep, (u + (row % 2) * unit / 4) % deep); }
    return Math.min(v % deep, laid === 'setts' ? (u + (row % 2) * unit / 6) % (unit / 3) : u % deep);
  }
  // How light one stone or board of such a floor is.
  private toned({ odd, laid }: Flag, [x, y]: readonly [number, number], [u, v]: readonly [number, number]): number {
    const { sheet: { unit, from, off } } = this;
    if (laid === 'chequer') { return odd ? 0.84 : 1.08; }
    if (laid === 'tiles') { return (Math.floor(u * 2 / unit) + Math.floor(v * 2 / unit)) % 2 ? 0.88 : 1.06; }
    if (laid === 'small') {
      const deep = unit / 2, row = Math.floor((y + off[1]) / deep);
      return 0.92 + 0.14 * FloorStone.hand.at(Math.floor((x + off[0] + (row % 2) * deep / 2) / deep), row, 9);
    }
    const row = Math.floor((y + off[1]) / unit * (laid === 'boards' ? 2.5 : 4)), i = laid === 'boards' ? Math.floor((x / unit
      + from.left + (row * 7) % 5) / 5) : Math.floor((x + off[0] + (row % 2) * unit / 6) * 3 / unit);
    return 0.84 + 0.3 * FloorStone.hand.at(i, row, 8);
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
    const { sheet, rgb } = this, { plan, from } = sheet, q = Lamplight.fine;
    const low = new Field(from.across * q, from.down * q);
    for (let s = 0; s < low.at.length; s++) {
      const n = sheet.square(Math.floor(s % low.wide / q), Math.floor(s / low.wide / q));
      low.at[s] = n >= 0 && plan.floor[n] === 'water' ? 1 : 0;
    }
    Waters.of(sheet, rgb, 'water', low);
  }
  // What lies flat on it; and what a building has laid there, no more even than its stone.
  private over({ paint }: Brush): void {
    const { rgb, rows: { fine, mid }, sheet } = this, { wide, tall, plan: { shapes } } = sheet;
    const [a, b] = [sheet.stoneGrain(1 / 4, 3), sheet.stoneGrain(1 / 2, 6)];
    for (let y = 0, s = 0; y < tall; y++) {
      if (shapes) { sheet.grain(a, y, fine); sheet.grain(b, y, mid); }
      for (let x = 0; x < wide; x++, s++) {
        const much = paint[s * 4 + 3]!;
        if (much <= 0) { continue; }
        const tone = shapes ? (0.8 + 0.22 * fine[x]! + 0.12 * mid[x]!) * much : much, p = s * 3, q = s * 4;
        for (let i = 0; i < 3; i++) { rgb[p + i] = rgb[p + i]! * (1 - much) + paint[q + i]! * tone; }
      }
    }
  }
}
