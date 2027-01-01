import { Candles } from '../candles';
import type { Brush, Colour } from './brush';
import type { Dice } from './dice';

// A flame: where it is, how bright, and how far it reaches, in squares. fire: of one that burns on coals, how far
// those go from its middle, and how high they are. bare: nothing of its flame is painted with those. steady: its light
// is on the floor for good, whoever draws its flame, as that of a hearth which is never let out.
export interface Lamp { x: number; y: number; bright: number; reach: number; fire?: { wide: number; high: number };
  bare?: true; steady?: true }
// Where things are painted: what stands, and what is flat on the floor. cold: every fire is down to its coals, and no
// flame is painted.
export interface Binding { from: readonly [number, number, number]; colour: Colour }
export interface ThingPaint { shed?: Binding[] | undefined; on: Brush; lies: Brush; cold?: boolean | undefined;
  turn?: number | undefined }

type Box = readonly [x: number, y: number, w: number, h: number];
// Where a thing stands, its middle, whether it lies across the page, the side its back is to, and chance for it alone;
// and the stone of the building it is in.
export interface Placed { box: Box; cx: number; cy: number; across: boolean; facing: number; dice: Dice;
  face: Colour }

// The few plain shapes that every thing is built up of, each with a colour and a height; and the flames among them.
export class ThingBrush {
  readonly lamps: Lamp[] = [];
  // How much is to be seen of what is made of many small parts, on a picture so small: fewer are drawn, and larger.
  readonly fine: number;
  readonly on: Brush;
  readonly lies: Brush;
  readonly cold: boolean;
  // A loose solid turns about the middle of its foot, the origin of the strip.
  readonly turn: number | undefined;
  readonly shed: Binding[] | undefined;
  constructor({ on, lies, cold = false, turn, shed }: ThingPaint) {
    this.shed = shed;
    this.turn = turn;
    this.on = on; this.lies = lies; this.cold = cold; this.fine = Math.min(1, Math.max(0.4, on.unit / 16));
  }
  static of3([r, g, b]: Colour, by: number): Colour { return [r * by, g * by, b * by]; }
  // A colour so far from one to another.
  static between(a: Colour, b: Colour, t: number): Colour {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  // A box, less so much on every side.
  box([x, y, w, h]: Box, colour: Colour, high: number,
    ...[inset = 0.1, round = 0.05]: [inset?: number | Box, round?: number]): void {
    const [l, t, r, f] = typeof inset === 'number' ? [inset, inset, inset, inset] : inset;
    this.on.box([x + l, y + t, w - l - r, h - t - f], { colour, high }, round);
  }
  round(cx: number, cy: number, r: number, ...[colour, high]: [colour: Colour, high: number]): void {
    this.on.round(cx, cy, r, { colour, high });
  }
  // One that is higher in the middle than at its edge.
  dome([cx, cy, r]: readonly [number, number, number], colour: Colour, high: number, to: number): void {
    this.on.round(cx, cy, r, { colour, high, to });
  }
  glow(cx: number, cy: number, r: number, ...[colour, high]: [colour: Colour, high: number]): void {
    this.on.round(cx, cy, r, { colour, high, glow: true });
  }
  light(x: number, y: number, bright: number, reach: number): void { this.lamps.push({ x, y, bright, reach }); }
  // A fire, whose flame may be another's to draw.
  burns([x, y]: readonly [number, number], [bright, reach]: readonly [number, number],
    { steady, ...fire }: Lamp['fire'] & { steady?: boolean }): void {
    this.lamps.push({ x, y, bright, reach, fire, ...steady && { steady } });
  }
  candle(x: number, y: number, on: number): void {
    this.round(x, y, Candles.radius, [206, 194, 164], on + 0.24);
    this.glow(x, y, 0.04, [255, 214, 140], on + 0.32);
  }
}
