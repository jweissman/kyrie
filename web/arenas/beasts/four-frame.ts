import type { V } from '../figure/space';
import type { Chain, Jointed } from '../figure/jointed';
import type { Four } from './kinds';
import type { Limb } from './rig';
import { Wings, type Pair } from './wings';

// The bones of a beast on four legs, by number: its haunches, its chest, its neck in two, its head and its jaw, three
// lengths of tail, and three to a leg: the two behind first, and the left of each first.
export const FourBone = { rump: 0, chest: 1, neck: 2, nape: 3, head: 4, jaw: 5, tail: 6, leg: 9 } as const;

// Where the joints of one are, from its measures.
export class FourFrame {
  readonly hip: V;
  readonly back: V;
  readonly withers: V;
  readonly neck: V;
  readonly nape: V;
  readonly skull: V;
  readonly face: V;
  readonly tail: readonly [V, V, V, V];
  readonly limbs: readonly Limb[];
  readonly wing: Pair;
  constructor(readonly m: Four) {
    const { high, long, girth, deep, croup, neck, rise, droop, head, tail } = m, half = long / 2, hips = high * croup;
    this.hip = [-half, 0, hips - deep * 0.42];
    this.back = [0, 0, (high + hips) / 2 - deep * 0.4];
    this.withers = [half, 0, high - deep * 0.42];
    this.neck = [half + deep * 0.16, 0, high - deep * 0.34];
    const { up } = FourFrame;
    this.nape = up(this.neck, rise * 0.85, neck * 0.55);
    this.skull = up(this.nape, rise * 1.15, neck * 0.45);
    this.face = up(this.skull, rise - droop, head);
    this.wing = { root: [half - deep * 0.3, girth * 0.4, high - deep * 0.16], first: Wings.bone };
    const root: V = [-half - deep * 0.21, 0, hips - deep * 0.19], hangs = m.foot === 'paw'
      ? -Math.min(0.82, hips * 0.76 / Math.max(1, tail)) : -1.25;
    const one = up(root, Math.PI - hangs * 0.75, tail * 0.34), two = up(one, Math.PI - hangs, tail * 0.33);
    this.tail = [root, one, two, up(two, Math.PI - hangs * 0.8, tail * 0.33)];
    this.limbs = [-1, 1].flatMap(s => [this.hind(s)]).concat([-1, 1].map(s => this.fore(s)));
  }
  // How it is put together, for one that is thrown.
  get joints(): Jointed {
    const { m: { deep, girth, head, limb, tail }, limbs, neck, face } = this, round = 2.2 * limb;
    return { trunk: { behind: FourBone.rump, before: FourBone.chest, round: Math.min(deep, girth) * 0.45 },
      limbs: limbs.map(({ places, first }): Chain =>
        ({ places, bones: [first, first + 1, first + 2], round })) as unknown as Jointed['limbs'],
      head: { places: [neck, face], bones: [FourBone.neck, FourBone.nape, FourBone.head], round: head * 0.3 },
      ...tail && { tail: { places: this.tail, bones: [FourBone.tail, FourBone.tail + 1, FourBone.tail + 2], round } },
      with: [[FourBone.jaw, FourBone.head]] };
  }
  // So far from a place, upward by an angle from straight ahead.
  private static up(at: V, by: number, far: number): V {
    return [at[0] + Math.cos(by) * far, 0, at[2] + Math.sin(by) * far];
  }
  private get side(): number { return this.m.girth * 0.5 - this.m.limb * 3; }
  private hind(side: number): Limb {
    const { high, long, croup } = this.m, x = -long / 2, y = side * this.side, h = high * croup,
      paw = this.m.foot === 'paw';
    return { first: FourBone.leg + (side < 0 ? 0 : 3), bend: 1,
      places: [[x - 0.01 * h, y, h * 0.72], [x + h * 0.1, y, h * 0.48],
      [x - h * 0.09, y, h * (paw ? 0.24 : 0.3)], [x - h * 0.05, y, 0]] };
  }
  private fore(side: number): Limb {
    const { high, long } = this.m, x = long / 2, y = side * this.side, paw = this.m.foot === 'paw';
    return { first: FourBone.leg + (side < 0 ? 6 : 9), bend: -1,
      places: [[x + 0.04 * high, y, high * 0.66], [x - high * 0.05, y, high * 0.5],
      [x + high * 0.01, y, high * (paw ? 0.15 : 0.27)], [x + high * 0.02, y, 0]] };
  }
}
