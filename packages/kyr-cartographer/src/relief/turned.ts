import type { Box } from '../plan-types';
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
export type TurnedPaint = (on: Brush, lies: Brush, turn?: number) => void;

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
  private constructor(asked: TurnedAsked, paint: TurnedPaint) {
    const { unit, reach } = asked, by = this.by = unit * Turned.fine, half = Math.ceil(reach * by) + 2;
    const laid = { unit: by, left: -half / by, top: -half / by };
    this.from = new Brush(2 * half, 2 * half, laid, true);
    paint(this.from, new Brush(2 * half, 2 * half, laid));
    this.frame = Turned.framed(asked);
  }
  // Room for its height over it, and for its shadow to the right and below.
  private static framed({ unit, reach, high }: TurnedAsked): Frame {
    const [side, right, top, foot] = [0, 0.45, 1, 0.75].map(up =>
      Math.ceil((reach + up * high + 0.12) * unit) * Turned.fine) as [number, number, number, number];
    return [side, top, side + right, top + foot];
  }
  // As it was painted and no more. seen: so much of it as is looked at, in squares from its middle: a pool a whole hall
  // across is not drawn twice as large for one corner of it.
  static one(asked: TurnedAsked, paint: TurnedPaint, [x, y, w, h]: Box): Pick<Strip, 'wide' | 'size' | 'rgba' | 'foot'> {
    const { unit, high } = asked, { fine } = this, [left, top, across, down] = this.framed(asked), by = unit * fine;
    // A little more about it, for what is beside a point; and under it as far as what stands there comes up.
    const [l, r] = [x - 1, x + w + 1].map(v => this.within(v * unit, left, across)) as [number, number];
    const [t, f] = [y - 1, y + h + high + 1].map(v => this.within(v * unit, top, down)) as [number, number];
    const foot = [left / fine - l, top / fine - t] as const;
    const size = [r - l, f - t] as const, rgba = new Uint8ClampedArray(size[0] * size[1] * 4);
    const laid = { unit: by, left: -foot[0] / unit, top: -foot[1] / unit };
    const on = new Brush(size[0] * fine, size[1] * fine, laid, true);
    paint(on, new Brush(1, 1, { unit: by, left: 0, top: 0 }));
    for (let s = 0; s < on.high.length; s++) {
      if (on.paint[s * 4 + 3]! > 0.5) { on.paint[s * 4 + 3] = 1; continue; }
      on.paint[s * 4 + 3] = 0; on.high[s] = 0; on.glow[s] = 0;
    }
    this.small(this.stood(on, asked, [l * fine, t * fine]), on.wide, rgba, [0, size[0]]);
    return { wide: size[0], size, rgba, foot };
  }
  // A place on the picture of a thing, told from its middle, or the edge of that picture where it is off it.
  private static within(v: number, from: number, most: number): number {
    return Math.min(most / this.fine, Math.max(0, Math.round(v) + from / this.fine));
  }
  static strip(asked: TurnedAsked, paint: TurnedPaint): Strip {
    const of = new Turned(asked, paint), { fine } = this, { turns = 1, unit } = asked, [left, top, w, h] = of.frame;
    const wide = w / fine, tall = h / fine, rgba = new Uint8ClampedArray(wide * turns * tall * 2 * 4);
    for (let i = 0; i < turns; i++) {
      const angle = i / turns * 2 * Math.PI;
      const on = of.from.surfaces ? of.projected(angle, paint) : of.turned(angle);
      for (const [row, all] of [this.stood(on, asked), of.shadow(on)].entries()) {
        this.small(all, w, rgba, [row * tall * wide * turns + i * wide, wide * turns]);
      }
    }
    return { wide: wide * turns, tall: tall * 2, rgba, unit, size: [wide, tall], foot: [left / fine, top / fine],
      turns };
  }
  // Made smaller and put in a picture so many points wide, from one point of it on.
  private static small(all: Float32Array, w: number, out: Uint8ClampedArray,
    [from, wide]: readonly [number, number]): void {
    for (let y = 0, s = 0; s < all.length / 4; y++, s += w) {
      for (let x = 0; x < w / 2; x++, s += 2) {
        const a = s * 4, b = a + 4, c = a + w * 4, d = c + 4;
        const i = all[a + 3]!, j = all[b + 3]!, k = all[c + 3]!, l = all[d + 3]!;
        const much = i + j + k + l, q = (from + y * wide + x) * 4;
        if (!much) { continue; }
        for (let n = 0; n < 3; n++) {
          out[q + n] = (all[a + n]! * i + all[b + n]! * j + all[c + n]! * k + all[d + n]! * l) / much;
        }
        out[q + 3] = much / 4 * 255;
      }
    }
  }
  // Turning the height field of a shelf would close every opening. Project the same faces afresh,
  // using the whole frame for a diagonal and the heights alone for the shadow.
  private projected(angle: number, paint: TurnedPaint): Brush {
    const { by: unit, frame: [left, top, w, h] } = this;
    const on = new Brush(w, h, { unit, left: -left / unit, top: -top / unit });
    paint(on, new Brush(1, 1, on.from), angle);
    for (let s = 0; s < on.high.length; s++) { if (on.high[s]) { on.paint[s * 4 + 3] = 1; } }
    return on;
  }
  private static faces({ wide, tall, surfaces }: Brush, light?: Colour): Float32Array {
    const out = new Float32Array(wide * tall * 4);
    for (const row of surfaces!.values()) {
      for (let i = 0; i < row.length; i += 6) {
        const p = (row[i + 1]! * wide + row[i]!) * 4;
        for (let j = 0; j < 3; j++) { out[p + j] = row[i + 2 + j]! * (light?.[j] ?? this.bright); }
        out[p + 3] = 1;
      }
    }
    return out;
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
  // Stood up the page as it is on a floor (Raised), with nothing about it. ox, oy: where in it this begins.
  private static stood(on: Brush, { light }: TurnedAsked,
    [ox, oy]: readonly [number, number] = [0, 0]): Float32Array {
    if (on.surfaces) { return this.faces(on, light); }
    const { wide, tall, unit, paint, high, glow } = on, feet = Turned.feet(on), out = new Float32Array(wide * tall * 4);
    const { bright } = Turned, lit = light ?? [bright, bright, bright], grain = Grain.of(unit / 4, 11);
    const reach = Math.max(1, Math.round(unit / 8)), top = new Int32Array(wide).fill(tall);
    for (let y = tall - 1; y >= 0; y--) {
      for (let x = reach; x < wide - reach; x++) {
        const s = y * wide + x, p = s * 4, up = Math.max(1, Math.round(high[s]! * Raised.over));
        if (!paint[p + 3]) { continue; }
        const side = Math.min(1, Math.max(-1, (feet.at[s + reach]! - feet.at[s - reach]!) * 1.2));
        const under = paint[p + wide * 4 + 3] ? high[s + wide]! * Raised.over : up;
        const slope = Math.min(unit / 4, Math.ceil(Math.max(0, up - under))), from = Math.max(0, y - up);
        const rough = 0.94 + 0.14 * grain.point(x + ox, y + oy);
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
