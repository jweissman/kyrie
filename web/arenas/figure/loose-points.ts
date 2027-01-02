import type { V } from './space';

// Two points that keep their distance: no nearer than the least and no further than the most; and how much of what is
// amiss is put right at once, from 0 to 1.
export interface Tie { a: number; b: number; least: number; most: number; firm: number }
// All the ties of a body as numbers alone, as a thousand of them are looked to for each body in a frame: which two; and
// the least, the most, and how much of what is amiss each of the two goes.
export interface Ties { pairs: Int32Array; holding: Float64Array }
// A point of a body: where it is; how round the body is about it, and how light it is beside the others.
export interface Point3 { at: V; round: number; light: number }

// Points that fall, each tied to others (DR-729): where each is and was a moment ago, and by that how fast it goes. In
// hundredths of a square, and all steps of one length, so that the same throw falls the same way again.
export class LoosePoints {
  // How long a step is, in seconds; how often all ties are put right in each; and how much of its pace a point keeps
  // along the floor and up from it, as it strikes that, and through the air.
  static readonly step = 1 / 120;
  private static readonly firm = 4;
  private static readonly keeps = { along: 0.55, up: 0.28, air: 0.997 } as const;
  readonly now: Float64Array;
  private readonly was: Float64Array;
  private readonly pairs: Int32Array;
  private readonly holding: Float64Array;
  // How far any of them went in the last step, along one of the three ways.
  moved = Infinity;
  constructor(private readonly points: readonly Point3[], ties: Ties, paces: readonly V[]) {
    this.now = Float64Array.from(points.flatMap(p => p.at));
    [this.pairs, this.holding] = [ties.pairs, ties.holding];
    this.was = this.now.map((n, i) => n - paces[Math.floor(i / 3)]![i % 3]! * LoosePoints.step);
  }
  // The lighter goes the further.
  static ties(all: readonly Tie[], points: readonly Pick<Point3, 'light'>[]): Ties {
    return { pairs: Int32Array.from(all.flatMap(({ a, b }) => [a * 3, b * 3])),
      holding: Float64Array.from(all.flatMap(({ a, b, least, most, firm }) => {
        const one = points[a]!.light, other = points[b]!.light, whole = one + other;
        return [least, most, firm / whole * one, firm / whole * other];
      })) };
  }
  at(n: number): V { return [this.now[n * 3]!, this.now[n * 3 + 1]!, this.now[n * 3 + 2]!]; }
  // A step of their fall, by so much; after which whoever throws them may bring some of them elsewhere, before all are
  // held together again (holds).
  falls(pull: number): void {
    const { now, was } = this, { step, keeps } = LoosePoints, down = pull * step * step;
    for (let i = 0; i < now.length; i++) {
      const at = now[i]!;
      now[i] = at + (at - was[i]!) * keeps.air - (i % 3 === 2 ? down : 0);
      was[i] = at;
    }
  }
  holds(): void {
    const { now, was } = this, { firm } = LoosePoints;
    for (let n = 0; n < firm; n++) { this.tied(); this.floor(n === firm - 1); }
    let moved = 0;
    for (let i = 0; i < now.length; i++) { moved = Math.max(moved, Math.abs(now[i]! - was[i]!)); }
    this.moved = moved;
  }
  // Every two that are too near or too far, brought so much of the way to where they should be.
  private tied(): void {
    const { now, pairs, holding } = this;
    for (let n = 0, m = 0; n < pairs.length; n += 2, m += 4) {
      const i = pairs[n]!, k = pairs[n + 1]!, least = holding[m]!, most = holding[m + 1]!;
      const x = now[k]! - now[i]!, y = now[k + 1]! - now[i + 1]!, z = now[k + 2]! - now[i + 2]!;
      const far2 = x * x + y * y + z * z;
      if (far2 >= least * least && far2 <= most * most) { continue; }
      const far = Math.sqrt(far2) || 0.001, by = (far - (far < least ? least : most)) / far;
      const one = by * holding[m + 2]!, other = by * holding[m + 3]!;
      now[i]! += x * one; now[i + 1]! += y * one; now[i + 2]! += z * one;
      now[k]! -= x * other; now[k + 1]! -= y * other; now[k + 2]! -= z * other;
    }
  }
  // None goes into the floor. last: what strikes it loses its pace, once in a step.
  private floor(last: boolean): void {
    const { now, was, points } = this, { along, up } = LoosePoints.keeps;
    for (let n = 0; n < points.length; n++) {
      const i = n * 3, { round } = points[n]!, z = now[i + 2]!;
      if (z > round + 0.01) { continue; }
      const fell = was[i + 2]! - z;
      now[i + 2] = Math.max(z, round);
      if (!last) { continue; }
      was[i] = now[i]! - (now[i]! - was[i]!) * along;
      was[i + 1] = now[i + 1]! - (now[i + 1]! - was[i + 1]!) * along;
      if (fell > 0.3) { was[i + 2] = now[i + 2]! - fell * up; }
    }
  }
  // All of a part of them brought aside by so much, and not sped by it, but for what it drags along.
  shift(from: number, to: number, [x, y, z]: V): void {
    for (let i = from * 3; i < to * 3; i += 3) { this.now[i]! += x; this.now[i + 1]! += y; this.now[i + 2]! += z; }
  }
  // Each so much of its way to where it is wanted.
  drawn(to: readonly V[], part: number): void {
    for (const [n, at] of to.entries()) {
      for (let k = 0; k < 3; k++) { this.now[n * 3 + k]! += (at[k]! - this.now[n * 3 + k]!) * part; }
    }
  }
}
