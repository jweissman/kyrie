import { Brush, type Colour } from './brush';
import { Field } from './field';
import { Grain } from './grain';
import { Raised } from './raised';

// So many pictures of one thing side by side, the first as it was painted and each a step clockwise of the last, all
// of a size; and under them, in the same order, its shadow alone. unit: how many points to a square. size: of one
// picture, in points. foot: the point of it that is over the thing's middle on the floor; in its shadow the same.
export interface Strip { wide: number; tall: number; rgba: Uint8ClampedArray<ArrayBuffer>; unit: number;
  size: readonly [number, number]; foot: readonly [number, number]; turns: number }
// reach: how far it goes from its middle, whichever way it is turned, and high how high it stands, in squares.
// light: the light it is painted in, where that is not as much as falls anywhere.
export interface TurnedAsked { unit: number; turns?: number; reach: number; high: number; light?: Colour }
// What paints it from over it, its middle at the corner that squares are told from.
export type TurnedPaint = (on: Brush, lies: Brush) => void;

type Frame = readonly [left: number, top: number, wide: number, tall: number];

// A thing painted from over it, by its colours and its heights, turned on the floor and stood up again: so that it is
// lit from the same side however it stands.
export class Turned {
  // The light it is painted in, which is as much as falls anywhere on a floor (FloorLight).
  static readonly bright = 1.35;
  // It is drawn twice as large and made smaller, for a smooth edge.
  private static readonly fine = 2;
  private readonly from: Brush;
  private readonly by: number;
  private readonly frame: Frame;
  private constructor(private readonly asked: TurnedAsked, paint: TurnedPaint) {
    const { unit, reach, high } = asked, by = this.by = unit * Turned.fine, half = Math.ceil(reach * by) + 2;
    const laid = { unit: by, left: -half / by, top: -half / by };
    this.from = new Brush(2 * half, 2 * half, laid, true);
    paint(this.from, new Brush(2 * half, 2 * half, laid));
    // Room for its height over it, and for its shadow to the right and below.
    const [side, right, top, foot] = [0, 0.45, 1, 0.75].map(up =>
      Math.ceil((reach + up * high + 0.12) * unit) * Turned.fine) as [number, number, number, number];
    this.frame = [side, top, side + right, top + foot];
  }
  // As it was painted and no more.
  static one(asked: TurnedAsked, paint: TurnedPaint): Pick<Strip, 'wide' | 'size' | 'rgba' | 'foot'> {
    const of = new Turned(asked, paint), { fine } = this, [left, top, w, h] = of.frame, wide = w / fine;
    const rgba = new Uint8ClampedArray(wide * h / fine * 4);
    this.small(of.stood(of.turned(0)), w, (x, y, p) => { rgba.set(p, (y * wide + x) * 4); });
    return { wide, size: [wide, h / fine], rgba, foot: [left / fine, top / fine] };
  }
  static strip(asked: TurnedAsked, paint: TurnedPaint): Strip {
    const of = new Turned(asked, paint), { fine } = this, { turns = 1, unit } = asked, [left, top, w, h] = of.frame;
    const wide = w / fine, tall = h / fine, rgba = new Uint8ClampedArray(wide * turns * tall * 2 * 4);
    for (let i = 0; i < turns; i++) {
      const on = of.turned(i / turns * 2 * Math.PI);
      for (const [row, all] of [of.stood(on), of.shadow(on)].entries()) {
        this.small(all, w, (x, y, p) => {
          const q = ((row * tall + y) * wide * turns + i * wide + x) * 4;
          rgba.set(p, q);
        });
      }
    }
    return { wide: wide * turns, tall: tall * 2, rgba, unit, size: [wide, tall], foot: [left / fine, top / fine],
      turns };
  }
  private static small(all: Float32Array, w: number, put: (x: number, y: number, p: readonly number[]) => void): void {
    const h = all.length / 4 / w;
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const at = [y * w + x, y * w + x + 1, (y + 1) * w + x, (y + 1) * w + x + 1].map(s => s * 4);
        const much = at.reduce((n, s) => n + all[s + 3]!, 0);
        if (!much) { continue; }
        put(x / 2, y / 2, [...[0, 1, 2].map(k => at.reduce((n, s) => n + all[s + k]! * all[s + 3]!, 0) / much),
          much / 4 * 255]);
      }
    }
  }
  // Its colours and heights as they lie when it is turned so far.
  private turned(turn: number): Brush {
    const { from, by, frame: [left, top, wide, tall] } = this, half = from.wide / 2;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const on = new Brush(wide, tall, { unit: by, left: 0, top: 0 });
    for (let y = 0, q = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++, q++) {
        const [u, v] = [x + 0.5 - left, y + 0.5 - top], a = u * c + v * s + half, b = v * c - u * s + half;
        const at = Math.floor(b) * from.wide + Math.floor(a);
        if (a < 1 || b < 1 || a >= from.wide - 1 || b >= from.wide - 1 || from.paint[at * 4 + 3]! <= 0.5) { continue; }
        on.paint.set(from.paint.subarray(at * 4, at * 4 + 3), q * 4); on.paint[q * 4 + 3] = 1;
        on.high[q] = from.high[at]!; on.glow[q] = from.glow[at]!;
      }
    }
    return on;
  }
  private static feet({ paint, high, wide, tall, unit }: Brush): Field {
    const foot = new Field(wide, tall);
    for (let s = 0; s < foot.at.length; s++) { if (paint[s * 4 + 3]) {
      foot.at[s] = Math.min(1, high[s]! * 2 / unit); }
    }
    return foot.blurred(unit * 0.14, 1);
  }
  // Stood up the page as it is on a floor (Raised), with nothing about it.
  private stood(on: Brush): Float32Array {
    const { wide, tall, unit, paint, high, glow } = on, feet = Turned.feet(on), out = new Float32Array(wide * tall * 4);
    const { bright } = Turned, { light: lit = [bright, bright, bright] } = this.asked, grain = Grain.of(unit / 4, 11);
    const reach = Math.max(1, Math.round(unit / 8)), top = new Int32Array(wide).fill(tall);
    for (let y = tall - 1; y >= 0; y--) {
      for (let x = reach; x < wide - reach; x++) {
        const s = y * wide + x, p = s * 4, up = Math.max(1, Math.round(high[s]! * Raised.over));
        if (!paint[p + 3]) { continue; }
        const side = Math.min(1, Math.max(-1, (feet.at[s + reach]! - feet.at[s - reach]!) * 1.2));
        const under = paint[p + wide * 4 + 3] ? high[s + wide]! * Raised.over : up;
        const slope = Math.min(unit / 4, Math.ceil(Math.max(0, up - under))), from = Math.max(0, y - up);
        const rough = 0.94 + 0.14 * grain.point(x, y);
        for (let k = Math.min(y, top[x]! - 1); k >= from; k--) {
          const tone = glow[s] ? 1 - 0.3 * (k - from) / up : Raised.toned(k - from, { side, slope, high: up, rough });
          for (let i = 0; i < 3; i++) {
            out[(k * wide + x) * 4 + i] = Math.min(255, paint[p + i]! * tone * (glow[s] ? 1 : lit[i as 0]));
          }
          out[(k * wide + x) * 4 + 3] = 1;
        }
        top[x] = Math.min(top[x]!, from);
      }
    }
    return out;
  }
  // How dark it makes the floor: under it, close about it, and as far to the right and down as it is high (Shade).
  private shadow(on: Brush): Float32Array {
    const { wide, tall, unit, paint, high } = on, feet = Turned.feet(on), out = new Float32Array(wide * tall * 4);
    let last = new Float32Array(wide + 1), now = new Float32Array(wide + 1);
    const cast = new Field(wide, tall);
    for (let y = 0, s = 0; y < tall; y++) {
      let left = 0;
      for (let x = 0; x < wide; x++, s++) {
        const past = last[x]! * 0.38 + left * 0.62 - 1, own = high[s]! * 0.8;
        left = last[x]!;
        now[x] = Math.max(0, past, own);
        cast.at[s] = paint[s * 4 + 3] ? 1 : Math.min(1, Math.max(0, past / (unit * 0.14)));
      }
      [last, now] = [now, last];
    }
    const soft = cast.blurred(unit * 0.04, 1);
    for (let s = 0; s < feet.at.length; s++) {
      out[s * 4 + 3] = 1 - (1 - 0.4 * soft.at[s]!) * (1 - 0.5 * Math.min(1, feet.at[s]!));
    }
    return out;
  }
}
