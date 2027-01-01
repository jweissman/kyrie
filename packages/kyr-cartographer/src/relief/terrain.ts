import { Chance } from '../chance';
import type { StructureLand } from '../structure-types';
import { Brush, type Colour } from './brush';
import { Coarse } from './coarse';
import { Dice } from './dice';
import { Field } from './field';
import type { Sheet } from './sheet';
import { ThingBrush } from './thing-brush';

// The two colours of a land; what is scattered over it, how many to a square: grass in tufts, of the two colours it
// has, and stones.
interface Look { low: Colour; high: Colour; tufts: number; grass: readonly [Colour, Colour];
  stones: number; stone: Colour }
type Wides = Record<'great' | 'mid' | 'bend', Coarse>;

// A land that is walked on or fought in, or looked at from close by: broad and quiet, no part of it the same as
// another, and small things growing and lying on it, which are what an eye goes by. It is told by where on the plan a
// place is and by nothing else, so that a part of it painted by itself is the same as in the whole.
export class Terrain {
  static readonly night: Colour = [0.74, 0.76, 0.84];
  private static readonly earth: Colour = [112, 88, 60];
  private static readonly of: Record<StructureLand | 'beach', Look> = {
    forest: { low: [52, 68, 40], high: [92, 104, 58], tufts: 2.6, grass: [[38, 58, 32], [134, 146, 82]], stones: 0.12,
      stone: [118, 118, 108] },
    desert: { low: [128, 98, 62], high: [166, 132, 86], tufts: 0.1, grass: [[92, 78, 44], [158, 138, 84]], stones: 0.34,
      stone: [146, 118, 82] },
    snow: { low: [134, 148, 166], high: [184, 194, 204], tufts: 0.14, grass: [[70, 72, 66], [136, 132, 112]], 
      stones: 0.16, stone: [96, 104, 116] },
    ash: { low: [38, 35, 37], high: [62, 56, 56], tufts: 0, grass: [[0, 0, 0], [0, 0, 0]], stones: 0.7,
      stone: [84, 76, 76] },
    under: { low: [51, 44, 48], high: [99, 81, 70], tufts: 0, grass: [[0, 0, 0], [0, 0, 0]], stones: 0.94,
      stone: [126, 111, 96] },
    beach: { low: [108, 103, 83], high: [192, 171, 123], tufts: 0.3, grass: [[83, 88, 55], [174, 157, 84]],
      stones: 0.68, stone: [131, 122, 104] },
    shore: { low: [20, 48, 58], high: [36, 72, 80], tufts: 0, grass: [[0, 0, 0], [0, 0, 0]], stones: 0,
      stone: [0, 0, 0] } };
  private readonly look: Look;
  private constructor(private readonly sheet: Sheet, private readonly name: StructureLand | 'beach',
    private readonly rgb: Float32Array) { this.look = Terrain.of[name]; }
  // Laid on the picture of a land, wherever that is seen.
  static lay(sheet: Sheet, name: StructureLand | 'beach', [rgb, solid]: readonly [Float32Array, Float32Array]): void {
    const terrain = new Terrain(sheet, name, rgb), { wide, tall, unit } = sheet, { night } = this;
    const wides: Wides = { great: terrain.wide(11, 1), mid: terrain.wide(3.4, 2), bend: terrain.wide(6, 3) };
    const trod = new Coarse(terrain.trodden(), unit / 4, wide), over = terrain.scattered(solid);
    const [ox, oy] = [(over.from.left - sheet.from.left) * unit, (over.from.top - sheet.from.top) * unit];
    const fine = sheet.stoneGrain(1 / 5, 31), row = sheet.row();
    for (let y = 0, s = 0; y < tall; y++) {
      wides.great.read(y); wides.mid.read(y); wides.bend.read(y); trod.read(y); sheet.grain(fine, y, row);
      for (let x = 0; x < wide; x++, s++) {
        if (!solid[s]) { continue; }
        terrain.point(s * 3, [x, y], wides);
        const o = ((y - oy) * over.wide + x - ox) * 4, tone = 0.93 + 0.14 * row[x]!, much = over.paint[o + 3]!;
        const rubbed = trod.row[x]! - 0.45 + (wides.mid.row[x]! - 0.5) * 0.7 + (row[x]! - 0.5) * 0.2;
        const worn = Math.min(0.8, Math.max(0, rubbed * 3));
        for (let i = 0, p = s * 3; i < 3; i++, p++) {
          const ground = rgb[p]! + (this.earth[i]! * (0.86 + 0.3 * wides.great.row[x]!) - rgb[p]!) * worn;
          rgb[p] = (ground + (over.paint[o + i]! - ground) * much * (1 - worn * 0.75)) * tone * night[i]!;
        }
      }
    }
  }
  // Unevenness of so many squares from one height of it to the next, that does not come round again.
  private wide(step: number, which: number): Coarse {
    const { from: { left, top, across, down }, unit, wide } = this.sheet, hand = new Chance(`land ${which}`);
    const out = new Field(across * 4, down * 4), eased = Terrain.eased;
    for (let j = 0, s = 0; j < out.tall; j++) {
      const v = (top + (j + 0.5) / 4) / step, n = Math.floor(v), t = eased(v - n);
      let at = Infinity, [a, b, c, d] = [0, 0, 0, 0];
      for (let i = 0; i < out.wide; i++, s++) {
        const u = (left + (i + 0.5) / 4) / step, m = Math.floor(u), q = eased(u - m);
        if (m !== at) {
          at = m; [a, b, c, d] = [hand.at(m, n), hand.at(m + 1, n), hand.at(m, n + 1), hand.at(m + 1, n + 1)];
        }
        const over = a + (b - a) * q;
        out.at[s] = over + (c + (d - c) * q - over) * t;
      }
    }
    return new Coarse(out, unit / 4, wide);
  }
  private static eased(this: void, t: number): number { return t * t * (3 - 2 * t); }
  // Where feet have worn it bare, four points to a square.
  private trodden(): Field {
    const { sheet, sheet: { from, plan: { shapes } } } = this, out = sheet.coarse();
    if (!sheet.ground && !shapes?.sky) { return new Field(from.across * 4, from.down * 4); }
    for (const { at, lies, line, wide = 1 } of shapes?.marks ?? []) {
      if (lies === 'earth') { out.with(...line ? Terrain.stretches(at, wide) : [at]); }
    }
    return out.field.blurred(2);
  }
  // A line of some width, each stretch of it a shape by itself.
  private static stretches(at: readonly (readonly [number, number])[], wide: number): (readonly [number, number])[][] {
    return at.slice(1).map(([bx, by], i) => {
      const [ax, ay] = at[i]!, long = Math.hypot(bx - ax, by - ay) || 1;
      const [u, v] = [(bx - ax) / long * wide / 2, (by - ay) / long * wide / 2];
      return [[ax - v - u, ay + u - v], [bx - v + u, by + u + v], [bx + v + u, by - u + v], [ax + v - u, ay - u - v]];
    });
  }
  private point(p: number, [x, y]: readonly [number, number], { great, mid, bend }: Wides): void {
    const { rgb, name, look: { low, high }, sheet: { unit, off } } = this;
    const [g, m, b] = [great.row[x]!, mid.row[x]!, bend.row[x]!];
    let t = g * 0.6 + m * 0.4, by = 1, hot = 1;
    if (name === 'desert') {
      by = 0.95 + 0.08 * Math.sin(((y + off[1]) / unit + 0.35 * (x + off[0]) / unit + b * 7) * 2 * Math.PI / 1.3) * m;
    } else if (name === 'shore') {
      // Ripples, each going off into nothing.
      const line = Math.abs((b * 3 + m * 0.35) % 0.5 - 0.25);
      t = g * 0.7 + m * 0.3; by = 1 + 0.5 * Math.max(0, 1 - line / 0.022) * Math.max(0, m * 1.6 - 0.6);
    } else if (name === 'ash') { hot = Math.abs(b * 0.75 + m * 0.25 - 0.5); }
    t = Math.min(1, Math.max(0, t * 1.2 - 0.1));
    for (let i = 0; i < 3; i++) { rgb[p + i] = (low[i]! + (high[i]! - low[i]!) * t) * by; }
    if (hot > 0.045) { return; }
    const glow = Math.max(0, 1 - hot / 0.009), about = (1 - hot / 0.045) ** 2;
    rgb[p] = rgb[p]! + 235 * glow + 70 * about; rgb[p + 1] = rgb[p + 1]! + 105 * glow + 20 * about;
    rgb[p + 2] = rgb[p + 2]! + 34 * glow + 6 * about;
  }
  // The small things on it, square by square, each by chances of its own: on a small picture fewer of them, and larger.
  // solid: where the land is seen; on a square that is not by any of that there is nothing to scatter.
  private scattered(solid: Float32Array): Brush {
    const { sheet, look, sheet: { unit, from: { left, top, across, down } } } = this, seen = this.by(solid);
    const [l, t, r, f] = this.within(seen), on = new Brush((r - l) * unit, (f - t) * unit, { unit, left: l, top: t });
    const few = Math.min(1, unit / 30), large = Math.min(1.7, Math.max(1, 20 / unit));
    for (let y = top - 1; y <= top + down; y++) {
      for (let x = left - 1; x <= left + across; x++) {
        if (!seen[(y - top + 1) * (across + 2) + x - left + 1]) { continue; }
        const dice = new Dice(x * 7919 + y * 104729 + 13), long = this.long(x + 0.5, y + 0.5);
        const thick = (0.4 + 1.2 * dice.next()) * long;
        for (let n = look.tufts * thick * few + dice.next(); n >= 1; n--) {
          Terrain.tuft(on, [x + dice.next(), y + dice.next(), large * long ** 0.5], look.grass, dice);
        }
        if (dice.next() < look.stones * Math.max(0.4, few) * (sheet.plan.shapes?.sky ? 0.3 : 1)) {
          this.stone(on, [x + dice.next(), y + dice.next(), large], dice);
        }
      }
    }
    return on;
  }
  // Which squares have any land on them or beside them, from one before the first of a row to one past the last.
  private by(solid: Float32Array): Uint8Array {
    const { unit, wide, tall, from: { across, down } } = this.sheet, row = across + 2;
    const out = new Uint8Array(row * (down + 2));
    for (let y = 0; y < tall; y++) {
      for (let x = 0, s = y * wide, n = (Math.floor(y / unit) + 1) * row + 1; x < wide; x++, s++) {
        if (!solid[s]) { continue; }
        const at = n + Math.floor(x / unit);
        if (out[at]! & 2) { continue; }
        out[at] = 3;
        for (const over of [-row, 0, row]) { for (let i = -1; i < 2; i++) { out[at + over + i]! |= 1; } }
      }
    }
    return out;
  }
  // The least box that all of those with land on them are in, in squares.
  private within(seen: Uint8Array): readonly [left: number, top: number, right: number, foot: number] {
    const { left, top, across } = this.sheet.from;
    let [l, t, r, f] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let s = 0; s < seen.length; s++) {
      if (!(seen[s]! & 2)) { continue; }
      const x = left + s % (across + 2) - 1, y = top + Math.floor(s / (across + 2)) - 1;
      l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x + 1); f = Math.max(f, y + 1);
    }
    return l === Infinity ? [left, top, left, top] : [l, t, r, f];
  }
  // How long the grass is there, and how thick: three times as thick by the wall of a court, where nobody walks.
  private long(x: number, y: number): number {
    const { sky } = this.sheet.plan.shapes!;
    if (!sky) { return 1; }
    const off = sky.flatMap(line => line.map(([bx, by], i) => {
      const [ax, ay] = line.at(i - 1)!, [dx, dy] = [bx - ax, by - ay];
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - ax - t * dx, y - ay - t * dy);
    })).reduce((a, b) => Math.min(a, b), 9);
    return 0.8 + 2.2 * Math.max(0, 1 - Math.max(0, off - 1.5) / 3.5);
  }
  private static tuft(on: Brush, [x, y, large]: readonly [number, number, number],
    [dark, light]: readonly [Colour, Colour], dice: Dice): void {
    const high = dice.between(0.14, 0.3) * large, tone = dice.next();
    for (let i = 0; i < 5; i++) {
      const foot = x + (i - 2) * 0.045 * large, lean = (i - 2) * 0.06 * large + dice.either(0.05);
      const up = high * dice.between(0.6, 1);
      on.shape([[foot - 0.028 * large, y], [foot + lean, y - up], [foot + 0.028 * large, y]],
        { colour: ThingBrush.between(dark, light, Math.min(1, 0.2 * i * tone + 0.1 + 0.3 * tone)), dark: 0.75 });
    }
  }
  private stone(on: Brush, [x, y, large]: readonly [number, number, number], dice: Dice): void {
    const { stone } = this.look, r = dice.between(0.05, 0.14) * large, tone = dice.between(0.75, 1.1);
    on.round(x + r * 0.35, y + r * 0.4, r * 1.05, { colour: [14, 15, 16], dark: 0.4 });
    on.round(x, y, r, { colour: ThingBrush.of3(stone, tone * 0.72) });
    on.round(x - r * 0.22, y - r * 0.26, r * 0.66, { colour: ThingBrush.of3(stone, tone * 1.08) });
  }
}
