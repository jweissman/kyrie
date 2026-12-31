import { Field } from './field';
import type { Sheet } from './sheet';
import type { Walls } from './walls';

// A floor from without: whatever is lowest on the page of it, wall or floor, stands on a foot of its own, whose face is
// seen below it; and past the foot its shadow lies, to the right.
export class Outside {
  // How far down a foot goes, in squares.
  static readonly foot = 1.15;
  // How far down its face each point is, in points, from 1 at the top; nothing where there is none.
  readonly low: Uint16Array;
  // How much shadow lies on the ground there.
  readonly cast: Field;
  readonly deep: number;
  private static readonly aside = 0.62;
  constructor({ wide, tall, unit, open }: Sheet, { high }: Walls) {
    this.deep = Math.round(unit * Outside.foot);
    this.low = new Uint16Array(wide * tall);
    const { low, deep } = this, since = new Int32Array(wide).fill(deep), shadow = new Field(wide, tall);
    let last = new Float32Array(wide), now = new Float32Array(wide);
    const full = deep * 1.6, { aside } = Outside;
    for (let y = 0, s = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++, s++) {
        if (high[s] || open.at[s]! > 0.5) { since[x] = 0; now[x] = full; continue; }
        const past = last[x]! * (1 - aside) + (x ? last[x - 1]! : 0) * aside - 1;
        since[x]!++; now[x] = Math.max(0, past);
        if (since[x]! <= deep) { low[s] = since[x]!; }
        shadow.at[s] = now[x]! / full;
      }
      [last, now] = [now, last];
    }
    this.cast = shadow.blurred(Math.max(0.7, unit * 0.1), 1);
  }
}
