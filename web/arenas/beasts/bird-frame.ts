import type { V } from '../figure/space';
import type { Bird } from './kinds';
import type { Limb } from './rig';
import { Wings, type Pair } from './wings';

// The bones of a bird, and of whatever else goes on two legs with its back level: its body, its neck in two, its head
// and its jaw, three lengths of tail, and three to a leg, the left first. Its wings have their own (Wings.bone).
export const BirdBone = { body: 0, neck: 1, nape: 2, head: 3, jaw: 4, tail: 5, leg: 8 } as const;

// Where the joints of one are, from its measures.
export class BirdFrame {
  readonly vent: V;
  readonly hips: V;
  readonly breast: V;
  readonly neck: V;
  readonly nape: V;
  readonly skull: V;
  readonly face: V;
  readonly tail: readonly [V, V, V, V];
  readonly legs: readonly Limb[];
  readonly wing: Pair;
  constructor(readonly m: Bird) {
    const { long, deep, girth, neck, rise, droop, head, tail, stoop, leg } = m, { up } = BirdFrame;
    this.hips = [0, 0, leg + deep * 0.2];
    this.vent = up(this.hips, Math.PI + stoop, long * 0.5);
    this.breast = up(this.hips, stoop, long * 0.5);
    this.neck = up(this.breast, stoop + 0.5, deep * 0.25);
    this.nape = up(this.neck, rise * 0.9, neck * 0.55);
    this.skull = up(this.nape, rise * 1.1, neck * 0.45);
    this.face = up(this.skull, rise - droop, head);
    const back = Math.PI + stoop * 0.7, one = up(this.vent, back, tail * 0.34), two = up(one, back, tail * 0.33);
    this.tail = [this.vent, one, two, up(two, back - 0.08, tail * 0.33)];
    this.legs = [-1, 1].map((s): Limb => {
      const y = s * girth * 0.27;
      return { first: BirdBone.leg + (s < 0 ? 0 : 3), bend: 1, places: [[0, y, leg * 1.02], [leg * 0.3, y, leg * 0.66],
        [-leg * 0.16, y, leg * 0.36], [leg * 0.06, y, 0]] };
    });
    this.wing = { root: [this.breast[0] - long * 0.06, girth * 0.4, this.breast[2] + deep * 0.3], first: Wings.bone,
      lie: stoop };
  }
  // So far from a place, upward by an angle from straight ahead.
  private static up(at: V, by: number, far: number): V {
    return [at[0] + Math.cos(by) * far, 0, at[2] + Math.sin(by) * far];
  }
}
