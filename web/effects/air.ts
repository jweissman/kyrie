import { flake, flakeCorners, fog, fogCorners, smoke, smokeCorners } from './air-shader';
import type { Point, Rgb, View } from './effect-types';
import { GlCard, type Kept } from './gl-card';
import { Wind, type Blows } from './wind';

// Where something of the air is at home, in squares of the floor, and how much of it there is, from 0 to 1. smokes: the
// mouth of a chimney, and how high; fires: how much fire is seen under it. banks: fog, so wide, and so flat to that.
// falls: the places of whatever is small, each one of a kind.
export interface Smokes { at: Point; high: number; much: number; fires?: number }
export interface Bank { at: Point; wide: number; flat: number; much: number }
export type Flake = 'ash' | 'sparks' | 'leaves';
export interface Falls { at: Point; of: Flake; much: number; high?: number }
export interface AirTold { smokes: readonly Smokes[]; banks: readonly Bank[]; falls: readonly Falls[] }
// How light the sky is, and what the smoke and the fog have of it; top and high: the floor's first line, and how many
// squares it goes down.
export interface Airs { view: View; wind: Blows; seconds: number; light: Rgb; top: number; high: number }

// All the air of a place, told to the card once. In a frame it is three pictures, and the page works out nothing of them
// but the wind and the time: a hundred chimneys cost the page what one does.
export class Air {
  // How many puffs a chimney has at once, how long each lasts, in seconds, how large it is as it leaves, and how high it
  // goes, in squares.
  private static readonly puffs = { many: 15, lasts: 9, size: 0.3, goes: 5.5 } as const;
  // The same of whatever is small, and what the shader knows it by.
  private static readonly small: Readonly<Record<Flake, { lasts: number; size: number; goes: number; kind: number }>> = {
    ash: { lasts: 13, size: 0.055, goes: 6, kind: 0 }, sparks: { lasts: 2.6, size: 0.05, goes: 3.4, kind: 1 },
    leaves: { lasts: 11, size: 0.14, goes: 4.5, kind: 2 } };
  private readonly smokes: Kept;
  private readonly banks: Kept;
  private readonly falls: Kept;
  constructor(private readonly card: GlCard, { smokes, banks, falls }: AirTold) {
    const { puffs: { many, lasts, size, goes }, small } = Air;
    this.smokes = card.keep(smokes.flatMap(({ at, high, much, fires = 0 }, n) => Array.from({ length: many }, (_, i) =>
      Air.six([(i + Air.own(n, 1)) / many % 1, Air.own(n * many + i, 2)], [...at, high, much],
        [lasts * (0.85 + 0.3 * Air.own(n, 3)), size, goes, fires])).flat()));
    this.banks = card.keep(banks.flatMap(({ at, wide, flat, much }, n) =>
      Air.six([Air.own(n, 4), Air.own(n, 5)], [...at, 0, much], [1, wide, flat, 0])));
    this.falls = card.keep(falls.flatMap(({ at, of, much, high = 0 }, n) => {
      const { lasts: long, size: wide, goes: far, kind } = small[of];
      return Air.six([Air.own(n, 6), Air.own(n, 7)], [...at, high, much], [long * (0.7 + 0.6 * Air.own(n, 8)), wide, far, kind]);
    }));
  }
  // What lies, before whatever is over it; each hidden by what stands before it, and hiding nothing itself.
  draw({ view, wind, seconds, light, top, high }: Airs): void {
    const { card, card: { gl } } = this, { x, y, scale, wide, tall } = view;
    const told = { view: [x, y, scale, 0], page: [wide, tall, top, high], wind: Wind.told(wind, seconds),
      light: GlCard.part(light) };
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false);
    card.use(fog, told, {}, fogCorners);
    card.again(this.banks);
    card.use(flake, told, {}, flakeCorners);
    card.again(this.falls);
    card.use(smoke, { ...told, fire: [0.9, 0.34, 0.08, 0] }, {}, smokeCorners);
    card.again(this.smokes);
  }
  private static six(own: Point, home: readonly number[], how: readonly number[]): number[] {
    return GlCard.six.flatMap(([a, b]) => [a * 2 - 1, b * 2 - 1, ...own, ...home, ...how, 0, 0, 0, 0, 0, 0, 0, 0]);
  }
  // A number of its own for each, from 0 to 1, and the same one always.
  static own(n: number, of: number): number {
    let h = Math.imul(n + 1, 2654435761) ^ Math.imul(of + 1, 1597334677);
    h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
}
