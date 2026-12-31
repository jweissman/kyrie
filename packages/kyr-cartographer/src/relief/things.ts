import type { FixtureKind, FloorPlan, PlanFixture, Point } from '../plan-types';
import type { Brush, Colour } from './brush';
import { Dice } from './dice';

// A flame: where it is, how bright, and how far it reaches, in squares.
export interface Lamp { x: number; y: number; bright: number; reach: number }
type Box = readonly [x: number, y: number, w: number, h: number];
// Where a thing stands, its middle, whether it lies across the page, the side its back is to, and chance for it alone.
interface Placed { box: Box; cx: number; cy: number; across: boolean; facing: number; dice: Dice }

// What stands and lies in the rooms, each built up of a few plain shapes with a colour and a height, a square high
// being 1. The nearer hides the farther by its height alone, so that they are painted in any order.
export class Things {
  private static readonly stone: Colour = [150, 141, 124];
  private static readonly wood: Colour = [116, 82, 52];
  private static readonly dark: Colour = [66, 46, 31];
  private static readonly iron: Colour = [84, 84, 87];
  private static readonly cloth: Colour = [112, 46, 40];
  private static readonly flame: Colour = [255, 178, 96];
  private readonly lamps: Lamp[] = [];
  private constructor(private readonly on: Brush, private readonly lies: Brush) {}
  // on: what stands; lies: what is flat on the floor.
  static of(plan: FloorPlan, on: Brush, lies: Brush): Lamp[] {
    const things = new Things(on, lies);
    for (const f of plan.fixtures) { things.thing(f, plan); }
    return things.lamps;
  }
  private thing({ kind, at, facing }: PlanFixture, { from: [ox, oy] }: FloorPlan): void {
    const [x, y, w, h] = at, dice = new Dice((x - ox) * 977 + (y - oy) * 31 + kind.length);
    const placed: Placed = { box: at, cx: x + w / 2, cy: y + h / 2, across: w >= h, facing, dice };
    if (!this.stony(kind, placed) && !this.lit(kind, placed) && !this.wooden(kind, placed)
      && !this.kept(kind, placed)) { this.left(kind, placed); }
  }
  // A box, less so much on every side.
  private box([x, y, w, h]: Box, colour: Colour, high: number,
    ...[inset = 0.1, round = 0.05]: [inset?: number | Box, round?: number]): void {
    const [l, t, r, f] = typeof inset === 'number' ? [inset, inset, inset, inset] : inset;
    this.on.box([x + l, y + t, w - l - r, h - t - f], { colour, high }, round);
  }
  private round(cx: number, cy: number, r: number, ...[colour, high]: [colour: Colour, high: number]): void {
    this.on.round(cx, cy, r, { colour, high });
  }
  private static of3([r, g, b]: Colour, by: number): Colour { return [r * by, g * by, b * by]; }
  private stony(kind: FixtureKind, { box, cx, cy, across }: Placed): boolean {
    const { stone } = Things, [x, y, w, h] = box;
    switch (kind) {
      case 'pillar':
        this.box(box, [104, 96, 84], 0.2, 0.14); this.box(box, [118, 109, 95], 0.3, 0.19, 0.12);
        this.round(cx, cy, 0.27, [132, 123, 107], 0.98); this.round(cx, cy, 0.31, stone, 1.06);
        return true;
      case 'statue':
        this.box(box, [98, 90, 78], 0.35, 0.16, 0.03);
        this.on.round(cx, cy, 0.24, { colour: [160, 151, 134], high: 1, to: 0.55 });
        this.on.round(cx, cy - 0.02, 0.11, { colour: [186, 177, 159], high: 1.16, to: 1 });
        return true;
      case 'tomb': case 'bier':
        this.box(box, [118, 110, 97], 0.36); this.box(box, [148, 139, 123], 0.46, 0.2);
        if (kind === 'tomb') {
          if (across) { this.box([x + 0.3, y + 0.34, w - 0.6, h - 0.68], [170, 161, 145], 0.58, 0, 0.14); }
          else { this.box([x + 0.34, y + 0.3, w - 0.68, h - 0.6], [170, 161, 145], 0.58, 0, 0.14); }
        }
        return true;
      case 'altar':
        this.box(box, [146, 137, 120], 0.55, 0.14, 0.03);
        this.box(across ? [x + w * 0.32, y + 0.13, w * 0.36, h - 0.26] : [x + 0.13, y + h * 0.32, w - 0.26, h * 0.36],
          Things.cloth, 0.57, 0, 0);
        for (const q of [0.16, 0.84]) { this.candle(across ? x + w * q : cx, across ? cy : y + h * q, 0.55); }
        this.lamps.push({ x: cx, y: cy, bright: 0.4, reach: 3.2 });
        return true;
      case 'throne':
        this.box(box, [118, 109, 95], 0.3, 0.06); this.box([cx - 0.4, cy - 0.4, 0.8, 0.8], [88, 61, 43], 0.62, 0, 0.04);
        this.box([cx - 0.26, cy - 0.26, 0.52, 0.52], Things.cloth, 0.66, 0);
        return true;
      default: return false;
    }
  }
  private candle(x: number, y: number, on: number): void {
    this.round(x, y, 0.07, [206, 194, 164], on + 0.24);
    this.on.round(x, y, 0.04, { colour: [255, 214, 140], high: on + 0.32, glow: true });
  }
  private lit(kind: FixtureKind, { box, cx, cy }: Placed): boolean {
    const { iron, flame } = Things;
    if (kind === 'brazier') {
      this.round(cx, cy, 0.3, Things.of3(iron, 0.8), 0.4); this.round(cx, cy, 0.34, iron, 0.6);
      this.on.round(cx, cy, 0.24, { colour: [214, 92, 38], high: 0.62, glow: true });
      this.on.round(cx, cy, 0.14, { colour: flame, high: 0.74, to: 0.62, glow: true });
      this.lamps.push({ x: cx, y: cy, bright: 0.95, reach: 6 });
      return true;
    }
    if (kind !== 'hearth' && kind !== 'fire') { return false; }
    if (kind === 'hearth') { this.box(box, [92, 84, 74], 0.7, 0.06); this.box(box, [34, 26, 22], 0.2, 0.2, 0.1); }
    else {
      for (let i = 0; i < 9; i++) {
        this.round(cx + Math.cos(i * 0.7) * 0.36, cy + Math.sin(i * 0.7) * 0.34, 0.09, [104, 95, 82], 0.14);
      }
    }
    for (const [r, colour, high] of [[0.27, [208, 84, 34], 0.22], [0.18, [246, 140, 58], 0.3],
      [0.09, [255, 210, 130], 0.4]] as const) {
      this.on.round(cx, cy, r, { colour, high, to: high - 0.08, glow: true });
    }
    this.lamps.push({ x: cx, y: cy, bright: 1.1, reach: 7 });
    return true;
  }
  private wooden(kind: FixtureKind, { box, cx, cy, across, dice }: Placed): boolean {
    const { wood, dark } = Things, [x, y, w, h] = box;
    switch (kind) {
      case 'table':
        this.box(box, dark, 0.3, 0.2); this.box(box, wood, 0.48, 0.12);
        for (const q of [1, 2]) {
          this.on.line(across ? [[x + 0.16, y + h * q / 3], [x + w - 0.16, y + h * q / 3]]
            : [[x + w * q / 3, y + 0.16], [x + w * q / 3, y + h - 0.16]], 0.03, { colour: dark, dark: 0.6 });
        }
        this.set(box, dice);
        return true;
      case 'bench': this.box(box, wood, 0.26, across ? [0.1, 0.32, 0.1, 0.32] : [0.32, 0.1, 0.32, 0.1]); return true;
      case 'stool': this.round(cx, cy, 0.2, wood, 0.3); return true;
      case 'crate':
        this.box(box, dark, 0.48, 0.14, 0.02); this.box(box, wood, 0.5, 0.2, 0.02);
        this.on.line([[x + 0.22, y + 0.22], [x + w - 0.22, y + h - 0.22]], 0.06, { colour: dark, dark: 0.8 });
        return true;
      case 'barrel':
        this.on.round(cx, cy, 0.31, { colour: dark, high: 0.56 }); this.round(cx, cy, 0.25, [130, 92, 58], 0.54);
        this.on.line([[cx - 0.22, cy], [cx + 0.22, cy]], 0.03, { colour: dark, dark: 0.7 });
        return true;
      case 'shelf': this.shelf(box, across, dice); return true;
      case 'rack': this.rack(box, across); return true;
      default: return false;
    }
  }
  // What was left on a table.
  private set([x, y, w, h]: Box, dice: Dice): void {
    for (let i = 0; i < Math.round(w * h * 1.4); i++) {
      const at = [x + 0.35 + (w - 0.7) * dice.next(), y + 0.35 + (h - 0.7) * dice.next()] as const, what = dice.next();
      if (what < 0.4) { this.round(...at, 0.15, [148, 142, 128], 0.52); this.round(...at, 0.1, [112, 105, 93], 0.52); }
      else if (what < 0.7) {
        this.round(...at, 0.075, [148, 112, 62], 0.66); this.round(...at, 0.045, [50, 22, 20], 0.66);
      }
      else { this.box([at[0] - 0.13, at[1] - 0.1, 0.26, 0.2], [172, 160, 132], 0.5, 0, 0); }
    }
  }
  private shelf([x, y, w, h]: Box, across: boolean, dice: Dice): void {
    const long = across ? w : h, n = Math.floor(long * 5.5), backs: Colour[] = [[118, 60, 46], [76, 84, 69],
      [132, 106, 66], [80, 69, 84], [146, 131, 103]];
    this.box([x, y, w, h], Things.dark, 0.78, 0.1, 0.02);
    for (let i = 0; i < n; i++) {
      const off = 0.15 + (long - 0.3) * i / n, wide = (long - 0.3) / n * 0.82, high = 0.76 + 0.08 * dice.next();
      this.box(across ? [x + off, y + 0.2, wide, 0.55] : [x + 0.2, y + off, 0.55, wide],
        backs[Math.floor(dice.next() * 5)]!, high, 0, 0);
    }
  }
  private rack([x, y, w, h]: Box, across: boolean): void {
    this.box([x, y, w, h], Things.dark, 0.5, 0.26, 0.02);
    for (let i = 0; i < 6; i++) {
      const off = 0.2 + i * (Math.max(w, h) - 0.4) / 5;
      this.box(across ? [x + off - 0.03, y + 0.12, 0.06, 0.76] : [x + 0.12, y + off - 0.03, 0.76, 0.06], [126, 97, 66],
        0.62, 0, 0);
      this.box(across ? [x + off - 0.06, y + 0.1, 0.12, 0.2] : [x + 0.1, y + off - 0.06, 0.2, 0.12], [152, 154, 158],
        0.68, 0, 0);
    }
  }
  private kept(kind: FixtureKind, { box, cx, cy, across, facing }: Placed): boolean {
    const { dark, iron } = Things, [x, y, w, h] = box;
    switch (kind) {
      case 'bed': {
        const pillow: Box = facing === 0 ? [x + 0.16, y, 0.4, h] : facing === 2 ? [x + w - 0.56, y, 0.4, h]
          : facing === 1 ? [x, y + 0.16, w, 0.4] : [x, y + h - 0.56, w, 0.4];
        this.box(box, dark, 0.22); this.box(box, [112, 60, 50], 0.3, 0.16);
        this.box(pillow, [160, 150, 129], 0.36, across ? [0, 0.22, 0, 0.22] : [0.22, 0, 0.22, 0], 0.08);
        return true;
      }
      case 'urn':
        this.on.round(cx, cy, 0.25, { colour: [130, 87, 61], high: 0.5, to: 0.3 });
        this.round(cx, cy, 0.14, [120, 80, 56], 0.54); this.round(cx, cy, 0.09, [46, 30, 23], 0.54);
        return true;
      case 'chest':
        this.box([x, y + 0.14, 1, 0.72], [134, 93, 49], 0.4);
        this.box([x + 0.43, y + 0.22, 0.14, 0.56], [198, 164, 92], 0.43, 0, 0);
        return true;
      case 'anvil':
        this.box([x, y, w, h], iron, 0.3, 0.3); this.box([x, y + 0.22, 1, 0.56], iron, 0.5, 0.12, 0.1);
        return true;
      default: return false;
    }
  }
  private left(kind: FixtureKind, { box: [x, y], cx, cy, dice }: Placed): void {
    if (kind === 'spike') {
      // A foot, and a point on it that leans a little; and most often a lesser one beside it.
      for (const [r, high, off] of [[dice.between(0.22, 0.3), dice.between(0.7, 1.1), [dice.either(0.06), 0.06]],
        [dice.between(0.12, 0.17), dice.between(0.3, 0.5), [dice.next() < 0.5 ? -0.27 : 0.27, 0.24]]] as const) {
        const at = [cx + off[0], cy + off[1]] as const, lean = dice.either(0.05);
        this.on.round(at[0], at[1], r * 1.3, { colour: [96, 86, 72], high: high * 0.22, to: 0 });
        this.on.round(at[0] + lean, at[1], r * 0.8, { colour: [112, 101, 85], high: high * 0.6, to: high * 0.12 });
        this.on.round(at[0] + lean * 1.6, at[1] - r * 0.1, r * 0.42,
          { colour: [134, 122, 103], high, to: high * 0.45 });
      }
    } else if (kind === 'mushroom') {
      for (let i = 0; i < 4; i++) {
        const high = dice.between(0.16, 0.32);
        this.on.round(x + dice.between(0.2, 0.8), y + dice.between(0.2, 0.8), dice.between(0.07, 0.15),
          { colour: [172, 143, 107], high, to: high - 0.08 });
      }
    } else if (kind === 'bones') {
      for (let i = 0; i < 4; i++) {
        const [u, v, turn] = [x + dice.between(0.28, 0.72), y + dice.between(0.28, 0.72), dice.next() * 3.1];
        this.lies.line([[u - 0.17 * Math.cos(turn), v - 0.17 * Math.sin(turn)], [u + 0.17 * Math.cos(turn), v
          + 0.17 * Math.sin(turn)]], 0.055, { colour: [178, 168, 145] });
      }
    } else if (kind === 'rubble') {
      for (let i = 0; i < 7; i++) {
        const r = 0.05 + 0.12 * dice.next() ** 2, tone = dice.between(0.8, 1.1),
          at = [x + dice.between(0.2, 0.8), y + dice.between(0.2, 0.8)] as const;
        this.on.shape(Array.from({ length: 6 }, (_, k) => {
          const turn = k * 1.047 + dice.next() * 0.6;
          return [at[0] + r * Math.cos(turn), at[1] + r * Math.sin(turn)] as const;
        }), { colour: Things.of3([114, 104, 89], tone), high: r * 1.6 });
      }
    } else if (kind === 'roots') {
      for (let i = 0; i < 3; i++) {
        const line = [[x + dice.between(0.15, 0.85), y + 0.1] as const];
        for (let k = 0; k < 5; k++) {
          const last = line.at(-1)!;
          line.push([Math.min(x + 0.92, Math.max(x + 0.08, last[0] + dice.either(0.18))), last[1] + 0.16]);
        }
        this.lies.line(line, 0.05, { colour: [86, 64, 44] });
      }
    } else if (kind === 'web') { this.web([x, y]); }
  }
  // From its corner of the square to where it hangs on either wall, thread after thread, with a few across them.
  private web([x, y]: Point): void {
    const thread = { colour: [168, 160, 146], dark: 0.3 } as const;
    for (const q of [0.3, 0.55, 0.8]) {
      this.lies.line([[x + 0.06 + q, y + 0.06], [x + 0.06 + q * 0.5, y + 0.06 + q * 0.5], [x + 0.06, y + 0.06 + q]],
        0.02, thread);
    }
    for (const [u, v] of [[0.85, 0.12], [0.55, 0.55], [0.12, 0.85]] as const) {
      this.lies.line([[x + 0.04, y + 0.04], [x + u, y + v]], 0.02, thread);
    }
  }
}
