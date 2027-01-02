import type { Point } from '../effect-types';
import { FireParts as F, type Held, type Shown } from './fire-parts';
import type { Piece } from './piece';
import { WebSpell } from './web-spell';

// How a rope is laid: how thick it is, as half of it; how far it hangs; and by what number the silk knows it for hemp.
interface Hemp { wide: number; sag: number; hemp: number }

// One noose about many, which is drawn in as they are, and the rope from it to the hand. Each part of it is behind them
// or before them, as the floor that it is over.
export class Noose {
  private static readonly many = 24;
  private static readonly each = 4;
  // How far past the outermost of them it goes, in squares; and how high it is.
  private static readonly is = { past: 0.45, up: 0.42 } as const;
  // t: for how long it has had them, in seconds.
  static about(all: readonly Point[], hand: Held, { wide, sag, hemp }: Hemp, t: number): Shown {
    const at: Point = [this.mean(all.map(p => p[0])), this.mean(all.map(p => p[1]))];
    const off = all.reduce((most, p) => Math.max(most, Math.hypot(p[0] - at[0], p[1] - at[1])), 0) + this.is.past;
    const far = off * (1.6 - 0.6 * F.soft(t / 0.18));
    const ring = { at, far, from: Math.atan2(hand.at[1] - at[1], hand.at[0] - at[0]) };
    const rope = { from: hand, to: this.place(ring, 0), wide, sag, flung: 0, own: [7, 20] as const, frays: false };
    const shown = WebSpell.at({ key: 'noose', at, far: 1, knots: [], ropes: [rope], films: [], caught: [] }, 1);
    const among = Array.from({ length: this.many / this.each }, (_, i) => this.part(ring, i, wide));
    return { ...shown, among: [...shown.among, ...among].map(p => this.hemp(p, hemp)) };
  }
  private static mean(all: readonly number[]): number { return all.reduce((a, b) => a + b, 0) / all.length; }
  private static hemp({ form: [from, to, much, own], ...p }: Piece, hemp: number): Piece {
    return { ...p, form: [from, to, much, own + hemp] };
  }
  private static place({ at: [x, y], far, from }: { at: Point; far: number; from: number }, n: number): Held {
    const turn = from + n / this.many * 2 * Math.PI;
    return { at: [x + Math.cos(turn) * far, y + Math.sin(turn) * far], up: this.is.up + 0.06 * Math.sin(turn * 3) };
  }
  private static part(ring: { at: Point; far: number; from: number }, i: number, wide: number): Piece {
    const { each, many } = this, line = Array.from({ length: each + 1 }, (_, n) => this.place(ring, i * each + n));
    const long = ring.far * 2 * Math.PI * each / many;
    return { of: 'webSilk', at: line[2]!.at, row: line.reduce((most, p) => Math.max(most, p.at[1]), -Infinity) + 0.05, box: [0, 0, 0, 0], line,
      wides: [wide, wide], turns: [this.place(ring, i * each - 1), this.place(ring, (i + 1) * each + 1)],
      form: [9 + long * i, 9 + long * (i + 1), 1, 7], turned: [-9, -9, -1, 99] };
  }
}
