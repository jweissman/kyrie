import type { Ground, Place } from './hall-types';

// The ways about a hall to whoever plays, for all who come after them at once (OR-14203): how far it is to them from
// every part of the floor, found once whenever they have gone from one part to another, and read by every foe. No foe
// looks for a way of its own.
export class HallWays {
  // How many parts there are to a square, each way; and how many of them on somebody looks, so as to go evenly.
  private static readonly fine = 2;
  private static readonly ahead = 3;
  // How wide a body the ways are found for, from its middle.
  private static readonly round = 0.4;
  private static readonly lost = 0x3fffffff;
  private readonly wide: number;
  private readonly fits: Uint8Array;
  private readonly far: Int32Array;
  // Each way out of a part: how much further on it is in the list, how far that is, and the two parts it passes
  // between.
  private readonly out: readonly (readonly [by: number, far: number, between: readonly number[]])[];
  private to = -1;
  constructor(ground: Ground, [across, down]: Place) {
    const { fine, round } = HallWays, wide = across * fine, tall = down * fine;
    this.wide = wide;
    this.fits = new Uint8Array(wide * tall);
    this.far = new Int32Array(wide * tall);
    for (let s = 0; s < this.fits.length; s++) {
      const [x, y] = this.middle(s), at = ground.stood([x, y], round);
      // The edge of the floor is never stood on, so that no part is next to one that is not there.
      const edge = s < wide || s >= wide * (tall - 1) || s % wide === 0 || s % wide === wide - 1;
      if (!edge && Math.hypot(at[0] - x, at[1] - y) < 0.05) { this.fits[s] = 1; }
    }
    this.out = [[1, 5, []], [-1, 5, []], [wide, 5, []], [-wide, 5, []], [1 + wide, 7, [1, wide]],
      [1 - wide, 7, [1, -wide]], [wide - 1, 7, [-1, wide]], [-1 - wide, 7, [-1, -wide]]];
  }
  private part([x, y]: Place): number {
    return Math.floor(y * HallWays.fine) * this.wide + Math.floor(x * HallWays.fine);
  }
  private middle(s: number): Place {
    const { fine } = HallWays;
    return [(s % this.wide + 0.5) / fine, (Math.floor(s / this.wide) + 0.5) / fine];
  }
  // That part, or the nearest beside it that can be stood on.
  private open(s: number): number {
    return this.fits[s] ? s : s + (this.out.find(([by]) => this.fits[s + by])?.[0] ?? 0);
  }
  // Found again, if whoever they lead to is in another part of the floor.
  lead(at: Place): void {
    const to = this.open(this.part(at));
    if (to === this.to) { return; }
    this.to = to;
    const { far, fits, out } = this;
    far.fill(HallWays.lost);
    far[to] = 0;
    // By rings: all that are so far off, and then those next further, since no way out of a part is longer than seven.
    const rings: number[][] = Array.from({ length: 8 }, () => []);
    rings[0]!.push(to);
    for (let n = 0, idle = 0; idle < 8; n++) {
      const ring = rings[n % 8]!;
      idle = ring.length ? 0 : idle + 1;
      for (const s of ring) {
        if (far[s] !== n) { continue; }
        for (const [by, long, between] of out) {
          if (!fits[s + by] || n + long >= far[s + by]! || between.some(b => !fits[s + b])) { continue; }
          far[s + by] = n + long;
          rings[(n + long) % 8]!.push(s + by);
        }
      }
      ring.length = 0;
    }
  }
  // Where somebody at a place goes next; nothing where there is no way.
  next(at: Place): Place | undefined {
    const { far, fits, out } = this;
    let s = this.open(this.part(at));
    if (!fits[s] || far[s] === HallWays.lost) { return undefined; }
    for (let i = 0; i < HallWays.ahead; i++) {
      let best = s;
      for (const [by, , between] of out) {
        if (far[s + by]! < far[best]! && !between.some(b => !fits[s + b])) { best = s + by; }
      }
      s = best;
    }
    return this.middle(s);
  }
}
