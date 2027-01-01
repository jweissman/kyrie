import type { V } from './space';

// Two points that keep their distance: no nearer than the least and no further than the most; and how much of what is
// amiss is put right at once, from 0 to 1.
export interface Tie { a: number; b: number; least: number; most: number; firm: number }
// A point of a body: where it is; how round the body is about it, and how light it is beside the others.
export interface Point3 { at: V; round: number; light: number }

// Points that fall, each tied to others (DR-729): where each is and was a moment ago, and by that how fast it goes. In
// hundredths of a square, and all steps of one length, so that the same throw falls the same way at any pace of frames.
export class LoosePoints {
  // How long a step is, in seconds; how often all ties are put right in each; and how much of its pace a point keeps
  // along the floor and up from it, as it strikes that, and through the air.
  static readonly step = 1 / 120;
  private static readonly firm = 4;
  private static readonly keeps = { along: 0.55, up: 0.28, air: 0.997 } as const;
  readonly now: Float64Array;
  private readonly was: Float64Array;
  // How far any of them went in the last step, along one of the three ways.
  moved = Infinity;
  constructor(private readonly points: readonly Point3[], private readonly ties: readonly Tie[], paces: readonly V[]) {
    this.now = Float64Array.from(points.flatMap(p => p.at));
    this.was = this.now.map((n, i) => n - paces[Math.floor(i / 3)]![i % 3]! * LoosePoints.step);
  }
  at(n: number): V { return [this.now[n * 3]!, this.now[n * 3 + 1]!, this.now[n * 3 + 2]!]; }
  // pull: how fast they fall. put: what whoever throws them has to say of where some of them are.
  steps(pull: number, put: () => void): void {
    const { now, was, ties } = this, { step, keeps, firm } = LoosePoints, down = pull * step * step;
    for (let i = 0; i < now.length; i++) {
      const at = now[i]!;
      now[i] = at + (at - was[i]!) * keeps.air - (i % 3 === 2 ? down : 0);
      was[i] = at;
    }
    put();
    for (let n = 0; n < firm; n++) { for (const tie of ties) { this.held(tie); } this.floor(n === firm - 1); }
    let moved = 0;
    for (let i = 0; i < now.length; i++) { moved = Math.max(moved, Math.abs(now[i]! - was[i]!)); }
    this.moved = moved;
  }
  private held({ a, b, least, most, firm }: Tie): void {
    const { now, points } = this, [i, k] = [a * 3, b * 3];
    const x = now[k]! - now[i]!, y = now[k + 1]! - now[i + 1]!, z = now[k + 2]! - now[i + 2]!;
    const far = Math.sqrt(x * x + y * y + z * z) || 0.001, want = far < least ? least : far > most ? most : far;
    if (want === far) { return; }
    const one = points[a]!.light, other = points[b]!.light, by = (far - want) / far * firm / (one + other);
    now[i]! += x * by * one; now[i + 1]! += y * by * one; now[i + 2]! += z * by * one;
    now[k]! -= x * by * other; now[k + 1]! -= y * by * other; now[k + 2]! -= z * by * other;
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
      for (const k of [i, i + 1]) { was[k] = now[k]! - (now[k]! - was[k]!) * along; }
      if (fell > 0.3) { was[i + 2] = now[i + 2]! - fell * up; }
    }
  }
  // All of a part of them brought aside by so much, and not sped by it, but for what it drags along.
  shift(from: number, to: number, [x, y]: readonly [number, number]): void {
    for (let i = from * 3; i < to * 3; i += 3) { this.now[i]! += x; this.now[i + 1]! += y; }
  }
  // Each so much of its way to where it is wanted.
  drawn(to: readonly V[], part: number): void {
    for (const [n, at] of to.entries()) {
      for (let k = 0; k < 3; k++) { this.now[n * 3 + k]! += (at[k]! - this.now[n * 3 + k]!) * part; }
    }
  }
}
