import type { Ink } from '../figure/inks';
import type { V } from '../figure/space';
import { Coat, type Hide } from './hide';
import type { Two } from './kinds';
import { TwoBow } from './two-bow';
import { TwoBone as B, type TwoFrame } from './two-frame';

type Coats = (typeof Ink)[keyof typeof Ink];
// A length of a thing that is held, by its cross-sections: how far each is from the hand, how wide and how deep, and
// how
// far it stands up, all in parts of how tall they are who hold it.
interface Length { ink: Coats; sides: number; cuts: readonly (readonly [far: number, wide: number, deep?: number,
  up?: number])[] }

// What a beast on two legs has in its hands. It lies across the palm, and is told forward: with the forearm level, it
// stands up.
export class TwoHeld {
  private static readonly things: Readonly<Record<Exclude<NonNullable<Two['holds']>, 'bow'>, readonly Length[]>> = {
    club: [{ ink: Coat.wood, sides: 5, cuts: [[-0.05, 0.016], [0.1, 0.018], [0.36, 0.044], [0.5, 0.032]] }],
    spear: [{ ink: Coat.wood, sides: 4, cuts: [[-0.5, 0.011], [0.62, 0.011]] },
      { ink: Coat.iron, sides: 4, cuts: [[0.62, 0.02, 0.008], [0.67, 0.028, 0.008], [0.79, 0.002]] }],
    staff: [{ ink: Coat.wood, sides: 5,
      cuts: [[-0.52, 0.01], [0.5, 0.014], [0.6, 0.03], [0.68, 0.034], [0.74, 0.012]] },
      { ink: Coat.horn, sides: 5, cuts: [[0.7, 0.012], [0.76, 0.026], [0.82, 0.004]] }],
    blade: [{ ink: Coat.wood, sides: 4, cuts: [[-0.05, 0.011], [0.05, 0.011]] },
      { ink: Coat.iron, sides: 4,
        cuts: [[0.05, 0.008, 0.024], [0.34, 0.007, 0.03, 0.01], [0.46, 0.002, 0.002, 0.035]] }],
    sling: [{ ink: Coat.wear, sides: 3, cuts: [[0, 0.009], [0.42, 0.012]] },
      { ink: Coat.horn, sides: 5, cuts: [[0.4, 0.03], [0.47, 0.045], [0.53, 0.02]] }] };
  constructor(private readonly hide: Hide, private readonly to: TwoFrame) {
    if (to.m.holds === 'bow') { new TwoBow(to).made(hide); } else if (to.m.holds) { this.thing(to.m.holds); }
    if (to.m.shield) { this.shield(); }
  }
  private thing(holds: Exclude<NonNullable<Two['holds']>, 'bow'>): void {
    const { m: { high, limb }, arms } = this.to, [x, y, z] = arms[1]![2], on = [B.arm + 5] as const;
    const from: V = [x + limb * 2, y + 0.5, z - limb * 3.6];
    for (const { ink, sides, cuts } of TwoHeld.things[holds]) {
      this.hide.tube(cuts.map(([far, w, d = w, up = 0]) => ({ on, w: w * high, d: d * high,
        at: [from[0] + far * high, from[1], from[2] + up * high] as const })), { sides, ink, under: 0 });
    }
  }
  // Upon the outer side of its left forearm.
  private shield(): void {
    const { m: { high }, arms } = this.to, [x, y, z] = arms[0]![2], on = [B.arm + 1] as const, r = high * 0.13;
    this.hide.tube([[2.5, 1, Coat.wood], [5, 0.94, Coat.wood], [7, 0.25, Coat.iron]].map(([out, part, ink]) =>
      ({ at: [x, y - out!, z + 3] as const, w: r * part!, on, ink: ink! })), { sides: 6, under: 0 });
  }
}
