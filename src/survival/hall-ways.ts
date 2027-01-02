import type { Ground, Parts, Place } from './hall-types';

// The ways about a hall to whoever plays, for all who come after them at once (OR-14203): how far it is to them from
// every part of the floor, found anew whenever they have gone from one part to another, and read by every foe. No foe
// looks for a way of its own.
export class HallWays {
  // How many parts there are to a square, each way; and how many of them on somebody looks, so as to go evenly.
  private static readonly fine = 2;
  private static readonly ahead = 3;
  // How wide a body the ways are found for, from its middle.
  private static readonly round = 0.4;
  // And how far aside from its middle one may have to stand in a part, as in a door of one square (OR-14349).
  private static readonly aside = 0.2;
  private static readonly lost = 0x3fffffff;
  // How far the ways go, in squares: nobody comes from further off.
  private static readonly reach = 100;
  private readonly wide: number;
  private readonly fits: Uint8Array;
  private readonly far: Int32Array;
  // The parts that can be gone to from each: eight to a part, the four beside it and then the four across its corners,
  // and nothing (-1) where there is no way.
  private readonly out: Int32Array;
  private to = -1;
  // The parts that were come to last, by how far off they are, eight rings of them; how far out it has been gone; and
  // how many rings since had nobody in them.
  private readonly rings: readonly number[][] = Array.from({ length: 8 }, () => []);
  private gone = 0;
  private idle = 0;
  // How many times it has been asked since it was last found again.
  private asked = 0;
  // often: how many ticks go by, at the least, before they are found again.
  constructor(ground: Ground, [across, down]: Place, private readonly often: number) {
    const { fine } = HallWays, wide = across * fine, tall = down * fine;
    this.wide = wide;
    this.far = new Int32Array(wide * tall);
    ({ fits: this.fits, out: this.out } = ground.parts ??= this.parts(ground, wide, tall));
  }
  private parts(ground: Ground, wide: number, tall: number): Parts {
    const fits = new Uint8Array(wide * tall), { round } = HallWays;
    for (let s = 0; s < fits.length; s++) {
      const [x, y] = this.middle(s);
      // Most of what is round a hall is wall, and is soon told by its middle.
      if (!ground.clear([x - 0.25, y], [x + 0.25, y])) { continue; }
      const at = ground.stood([x, y], round);
      // The edge of the floor is never stood on, so that no part is next to one that is not there.
      const edge = s < wide || s >= wide * (tall - 1) || s % wide === 0 || s % wide === wide - 1;
      if (!edge && Math.hypot(at[0] - x, at[1] - y) < HallWays.aside) { fits[s] = 1; }
    }
    return { fits, out: HallWays.ways(fits, wide, [1, -1, wide, -wide, 1 + wide, 1 - wide, wide - 1, -1 - wide]) };
  }
  // across a corner only where both parts beside it are open.
  private static ways(fits: Uint8Array, wide: number, steps: readonly number[]): Int32Array {
    const out = new Int32Array(fits.length * 8).fill(-1);
    for (let s = 0; s < fits.length; s++) {
      if (!fits[s]) { continue; }
      for (const [i, by] of steps.entries()) {
        const beside = i < 4 || (fits[s + (i < 6 ? 1 : -1)] && fits[s + (i % 2 ? -wide : wide)]);
        if (fits[s + by] && beside) { out[s * 8 + i] = s + by; }
      }
    }
    return out;
  }
  private part([x, y]: Place): number {
    return Math.floor(y * HallWays.fine) * this.wide + Math.floor(x * HallWays.fine);
  }
  private middle(s: number): Place {
    const { fine } = HallWays;
    return [(s % this.wide + 0.5) / fine, (Math.floor(s / this.wide) + 0.5) / fine];
  }
  // That part, or one beside it that can be stood on.
  private open(s: number): number {
    const { fits, wide } = this;
    return fits[s] ? s : [1, -1, wide, -wide, 1 + wide, 1 - wide, wide - 1, -1 - wide].map(by => s + by)
      .find(n => fits[n]) ?? s;
  }
  // Found again, if whoever they lead to is in another part of the floor; but not at every tick of somebody who runs.
  lead(at: Place): void {
    if (this.to >= 0 && ++this.asked < this.often) { return; }
    const to = this.open(this.part(at));
    if (to === this.to) { return; }
    [this.to, this.asked] = [to, 0];
    this.far.fill(HallWays.lost);
    this.far[to] = 0;
    for (const ring of this.rings) { ring.length = 0; }
    this.rings[0]!.push(to);
    [this.gone, this.idle] = [0, 0];
  }
  // How far one part is, found by going out ring by ring: all that are so far off, and then those next further, since
  // no way out of a part is longer than seven. It goes no further than to the part that is asked about, and on from
  // there when one further off is: most of a hall has nobody in it.
  private off(s: number): number {
    const { far, out, rings } = this, { reach, fine } = HallWays;
    for (; far[s]! >= this.gone && this.idle < 8 && this.gone < reach * fine * 5; this.gone++) {
      const n = this.gone, ring = rings[n % 8]!, beside = rings[(n + 5) % 8]!, across = rings[(n + 7) % 8]!;
      this.idle = ring.length ? 0 : this.idle + 1;
      for (const from of ring) {
        if (far[from] !== n) { continue; }
        for (let i = 0; i < 8; i++) {
          const next = out[from * 8 + i]!, long = n + (i < 4 ? 5 : 7);
          if (next < 0 || long >= far[next]!) { continue; }
          far[next] = long;
          (i < 4 ? beside : across).push(next);
        }
      }
      ring.length = 0;
    }
    return far[s]!;
  }
  // Where somebody at a place goes next; nothing where there is no way.
  next(at: Place): Place | undefined {
    const { far, fits, out } = this;
    let s = this.open(this.part(at));
    if (!fits[s] || this.off(s) === HallWays.lost) { return undefined; }
    for (let i = 0; i < HallWays.ahead; i++) {
      let best = s;
      for (let j = s * 8; j < s * 8 + 8; j++) {
        const next = out[j]!;
        if (next >= 0 && far[next]! < far[best]!) { best = next; }
      }
      s = best;
    }
    return this.middle(s);
  }  // Where somebody at a place goes next who would be as far off as they can; nothing where there is no way further.
  away(at: Place): Place | undefined {
    const { fits, out } = this, from = this.open(this.part(at));
    if (!fits[from]) { return undefined; }
    let s = from;
    for (let i = 0; i < HallWays.ahead; i++) {
      let [best, most] = [s, this.off(s)];
      for (let j = s * 8; j < s * 8 + 8; j++) {
        const next = out[j]!, far = next < 0 ? HallWays.lost : this.off(next);
        if (far < HallWays.lost && far > most) { [best, most] = [next, far]; }
      }
      s = best;
    }
    return s === from ? undefined : this.middle(s);
  }
}
