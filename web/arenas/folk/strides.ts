import type { ArmPose, FootPose, Pose } from '../figure/joints';
import { Lofts } from '../figure/lofts';

// A moment of a foot that is off the floor: when, of the whole double step; how far before the hips, how high, and its
// toe.
type Step = readonly [when: number, ahead: number, up: number, toe: number];
// How somebody goes: how far a double step brings them, how soon, where a foot comes down before the hips, and how high
// it is carried; how far the arms swing; and how far their weight goes over each foot.
interface Gait { goes: number; lasts: number; down: number; lifts: number; arms: number; sways: number; lean: number }

// The walk of somebody who has all day and a weight of their own (DR-720): a foot that is down stays on its one place,
// from the heel to the toe, and the body goes over it, lowest as the weight comes on and highest as it passes.
export class Strides {
  static readonly gaits = {
    free: { goes: 86, lasts: 0.82, down: 21, lifts: 1, arms: 0.36, sways: 2.5, lean: 0.045 },
    skirt: { goes: 76, lasts: 0.76, down: 18.5, lifts: 0.7, arms: 0.26, sways: 2.2, lean: 0.03 },
    // Behind a laden cart, long and low; and in a wheel, whose boards go under them.
    pushes: { goes: 78, lasts: 0.95, down: 15, lifts: 0.6, arms: 0, sways: 2.6, lean: 0.34 },
    treads: { goes: 74, lasts: 0.95, down: 24, lifts: 1.25, arms: 0, sways: 2.2, lean: 0.2 },
    laden: { goes: 72, lasts: 0.78, down: 17.5, lifts: 0.75, arms: 0.1, sways: 3.3, lean: 0.06 } } as const;
  static readonly moments = 28;
  // For how much of a double step a foot is on the floor, and from when of it the heel comes up.
  private static readonly on = 0.62;
  private static readonly heel = 0.4;
  // The sole from the ankle: its heel, and the ball of the foot, which it turns on, and how far over it the ankle is.
  private static readonly sole = { heel: -5, ball: 8, high: 6 } as const;
  static of(gait: keyof typeof Strides.gaits, part: number): Pose {
    const own = Strides.gaits[gait], { arms, sways, lean } = own, { cos, PI } = Math;
    const feet = [0, 0.5].map(off => this.foot(own, part + off)) as [FootPose, FootPose];
    // The left foot is under them at 0.31 of it, and the right half a step later: the weight is over the one that is.
    const over = cos((part - 0.31) * 2 * PI), dips = cos((part - 0.07) * 4 * PI);
    return { down: 2.9 + 1.5 * dips, sway: -sways * over, lean: lean + 0.012 * dips, nod: 0.03 - 0.014 * dips,
      twist: -0.4 * arms * cos((part - 0.03) * 2 * PI), breath: 0.5, wind: 0.12,
      arms: [this.arm(part, arms), this.arm(part + 0.5, arms * 0.88)], feet };
  }
  // The arm hangs, and is swung by the shoulder: back as its own foot comes down, and the fore-arm after it.
  private static arm(part: number, much: number): ArmPose {
    const { cos, PI } = Math, swing = -much * cos((part - 0.05) * 2 * PI), late = -cos((part - 0.13) * 2 * PI);
    return { swing: swing + 0.03, out: 0.13, bend: 0.2 + much * (0.3 + 0.55 * late) };
  }
  private static foot({ goes, down, lifts }: Gait, part: number): FootPose {
    const at = (part % 1 + 1) % 1, { on, heel, sole } = this, last = this.up(0.9);
    if (at < 0.08) { return this.rolls(down - goes * at, 0.3 * (1 - at / 0.08) ** 1.5); }
    if (at < heel) { return { ahead: down - goes * at, up: 0, toe: 0 }; }
    if (at < on) {
      const t = (at - heel) / (on - heel), { ahead, up } = this.up(0.9 * t * t);
      return { ahead: down - goes * at + ahead, up, toe: -0.9 * t * t };
    }
    // From there to where it comes down again, past the other.
    const back = down - goes * on + last.ahead, lands = this.rolls(down, 0.3);
    const steps: Step[] = [[on, back, last.up, -0.9], [0.7, back * 0.62, 6.6 * lifts, -0.72], [0.8, down * 0.12, 5.4 * lifts,
      -0.2], [0.9, down * 0.84, 3 * lifts, 0.16], [0.965, down * 1.07, 1.9, 0.3], [1, down, lands.up, 0.3]];
    const i = Math.min(steps.length - 2, steps.findLastIndex(s => s[0] <= at)), t = (at - steps[i]![0])
      / (steps[i + 1]![0] - steps[i]![0]);
    const four = [i - 1, i, i + 1, i + 2].map(n => steps[Math.max(0, Math.min(steps.length - 1, n))]!);
    const [ahead, up, toe] = [1, 2, 3].map(k => Lofts.curve(four.map(s => s[k]!), t));
    return { ahead: ahead!, up: Math.max(0, up!), toe };
  }
  // On the heel, the toe so far up.
  private static rolls(ahead: number, toe: number): FootPose {
    const { heel, high } = this.sole, { cos, sin } = Math;
    return { ahead, up: Math.max(0, high * cos(toe) - heel * sin(toe) - high), toe };
  }
  // On the ball of the foot, the heel so far up: how far the ankle has gone on and up by that.
  private static up(by: number): { ahead: number; up: number } {
    const { ball, high } = this.sole, { cos, sin } = Math;
    return { ahead: ball - ball * cos(by) + high * sin(by), up: ball * sin(by) + high * cos(by) - high };
  }
  // The same to the other side.
  static mirrored({ arms, feet, sway = 0, twist = 0, look = 0, ...rest }: Pose): Pose {
    const [left, right] = feet.map(f => ({ ...f, turn: -(f.turn ?? 0) })) as [FootPose, FootPose];
    return { ...rest, arms: [arms[1], arms[0]], feet: [right, left], sway: -sway, twist: -twist, look: -look };
  }
  // Turning where they stand, to their right, by steps: so much of a turn is two of them, a foot each. A foot that is
  // down stays as it was set, and the body goes round over it; the head and then the shoulders are ahead of it.
  static readonly turn = 1.1;
  static readonly turned = 16;
  static turns(rest: Pose, part: number): Pose {
    const { cos, PI } = Math, sets = ([-1, 1] as const).map((side, n): FootPose => {
      const at = ((part + n * 0.5) % 1 + 1) % 1, off = at < 0.35, t = at / 0.35, e = t * t * (3 - 2 * t);
      // How far the foot is turned from the body: behind it until it is taken up, and then before it.
      const by = this.turn * (off ? -0.325 + 0.65 * e : 0.325 - 0.65 * (at - 0.35) / 0.65);
      const wide = 8.4 + (rest.feet[n]!.wide ?? 0);
      return { ahead: -side * wide * Math.sin(by) + 1, wide: wide * (cos(by) - 1) + (rest.feet[n]!.wide ?? 0),
        up: off ? 5 * Math.sin(t * PI) : 0, toe: off ? -0.25 * Math.sin(t * PI) : 0, turn: by };
    }) as [FootPose, FootPose];
    return { ...rest, down: 2 + 0.7 * cos((part - 0.02) * 4 * PI), sway: 2 * cos((part - 0.17) * 2 * PI), look: 0.55,
      twist: 0.16, feet: sets };
  }
}
