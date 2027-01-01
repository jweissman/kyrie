import type { V } from '../figure/space';
import type { Chain, Jointed } from '../figure/jointed';
import type { Two } from './kinds';
import type { Limb } from './rig';
import { Wings, type Pair } from './wings';

// The bones of a beast on two legs: its hips and chest, its neck, its head and its jaw, three lengths of tail, and
// three
// to an arm and to a leg, the left of each first.
export const TwoBone = { hips: 0, chest: 1, neck: 2, head: 3, jaw: 4, tail: 5, arm: 8, leg: 14 } as const;

// Where the joints of one are, from its measures.
export class TwoFrame {
  readonly hips: V;
  readonly waist: V;
  readonly ribs: V;
  readonly neck: V;
  readonly skull: V;
  readonly tail: readonly [V, V, V, V];
  readonly arms: readonly (readonly [V, V, V])[];
  readonly legs: readonly Limb[];
  readonly wing: Pair;
  // Whether it goes on its toes, its heel high behind it, as what has a tail and a snout does.
  readonly toes: boolean;
  constructor(readonly m: Two) {
    const { high, leg, neck, head, stoop, tail, wide, arm } = m, spine = high - leg - neck * 0.7 - head * 0.8;
    const { up } = TwoFrame;
    this.toes = tail > 0 && m.snout > 0.35;
    this.hips = [-Math.sin(stoop) * spine * 0.45, 0, leg];
    this.waist = up(this.hips, stoop * 0.35, spine * 0.3);
    this.ribs = up(this.waist, stoop * 0.8, spine * 0.4);
    this.neck = up(this.ribs, stoop * 1.25, spine * 0.3);
    this.skull = up(this.neck, stoop * 1.5 + 0.1, neck);
    const back: V = [this.hips[0] - m.deep * 0.35, 0, leg * 0.98];
    const one = up(back, -1.9, tail * 0.34), two = up(one, -1.75, tail * 0.33);
    this.tail = [back, one, two, up(two, -1.45, tail * 0.33)];
    this.arms = [-1, 1].map((s): readonly [V, V, V] => {
      const top: V = [this.neck[0] - m.deep * 0.06, s * wide * 0.46, this.neck[2] - m.deep * 0.16];
      const bend: V = [top[0] - arm * 0.02, top[1] + s * arm * 0.13, top[2] - arm * 0.5];
      return [top, bend, [bend[0] + arm * 0.05, bend[1] + s * arm * 0.05, bend[2] - arm * 0.46]];
    });
    this.wing = { root: [this.ribs[0] - m.deep * 0.44, wide * 0.1, this.ribs[2] + (this.neck[2] - this.ribs[2]) * 0.6],
      first: Wings.bone, tilt: 1.25 - stoop * 0.5 };
    this.legs = [-1, 1].map(s => this.leg(s));
  }
  // How it is put together, for one that is thrown. What a hand has hold of goes with the fore-arm.
  get joints(): Jointed {
    const { m, m: { deep, head, tail, limb, wide }, legs, arms, neck, skull } = this, round = 2 * limb;
    const limbs = [...legs.map(({ places, first }): Chain =>
      ({ places, bones: [first, first + 1, first + 2], round })),
      ...arms.map((places, i): Chain => {
        const first = TwoBone.arm + i * 3, held = i && m.holds && TwoFrame.held[m.holds];
        return held ? { places: [...places, this.end(held)], bones: [first, first + 1, first + 2], round }
          : { places, bones: [first, first + 1], round };
      })];
    return { trunk: { behind: TwoBone.hips, before: TwoBone.chest, round: Math.min(deep, wide) * 0.42 },
      limbs: limbs as unknown as Jointed['limbs'],
      head: { places: [neck, TwoFrame.up(skull, 0, head * 0.6)], bones: [TwoBone.neck, TwoBone.head],
        round: head * 0.42 },
      ...tail && { tail: { places: this.tail, bones: [TwoBone.tail, TwoBone.tail + 1, TwoBone.tail + 2], round } },
      with: [[TwoBone.jaw, TwoBone.head], [TwoBone.arm + 2, TwoBone.arm + 1], [TwoBone.arm + 5, TwoBone.arm + 4]] };
  }
  // How far from its hand the end is of what it holds (TwoHeld), in parts of its height; a bow goes with the arm.
  private static readonly held = { club: 0.46, spear: 0.76, staff: 0.76, blade: 0.44, sling: 0, bow: 0 } as const;
  private end(far: number): V {
    const { m: { high, limb }, arms } = this, [x, y, z] = arms[1]![2];
    return [x + limb * 2 + far * high, y + 0.5, z - limb * 3.6];
  }
  // So far from a place, forward by an angle from straight up.
  private static up(at: V, by: number, far: number): V {
    return [at[0] + Math.sin(by) * far, 0, at[2] + Math.cos(by) * far];
  }
  private leg(side: number): Limb {
    const { leg, hips } = this.m, y = side * hips * 0.27, x = this.hips[0] * 0.5, heel = this.toes ? 0.22 : 0.09;
    return { first: TwoBone.leg + (side < 0 ? 0 : 3), bend: 1,
      places: [[this.hips[0], y, leg * 0.96], [x + leg * (this.toes ? 0.2 : 0.07), y, leg * 0.52],
      [x - leg * (this.toes ? 0.1 : 0.01), y, leg * heel], [x, y, 0]] };
  }
}
