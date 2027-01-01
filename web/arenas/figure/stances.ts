import type { ArmPose, FootPose, Pose } from './joints';
import type { Move } from './moves';

// What the legs are free to do, and what the right hand has in it.
export type Stance = `${'free' | 'skirt'} ${'empty' | 'staff'}`;

// How what somebody wears and holds changes the way they stand and go: the same movements, with a shorter step in a long
// skirt, and with a hand that reaches to where a thing is held.
export class Stances {
  static readonly all: readonly Stance[] = ['free empty', 'free staff', 'skirt empty', 'skirt staff'];
  static of(stance: Stance, move: Move, pose: Pose): Pose {
    const [legs, right] = stance.split(' ') as [string, string], own = legs === 'skirt' ? this.skirted(pose) : pose;
    return right === 'staff' ? this.staff(move, own) : own;
  }
  private static skirted(pose: Pose): Pose {
    const short = (foot: FootPose): FootPose => ({ ...foot, ahead: foot.ahead * 0.72, up: foot.up * 0.55,
      toe: (foot.toe ?? 0) * 0.8 });
    return { ...pose, down: (pose.down ?? 0) * 0.7, feet: [short(pose.feet[0]), short(pose.feet[1])] };
  }
  // Upright beside them at rest, its foot on the floor; carried by its middle as they go, its head before them.
  private static staff(move: Move, pose: Pose): Pose {
    const [left, right] = pose.arms, still = move === 'stand';
    const arm: ArmPose = { ...right, by: still ? 1 : 0.8, to: still ? [23, 13, 61] : [23, 12, 63] };
    return { ...pose, arms: [left, arm], right: still ? [0, 0, 1] : move === 'walk' ? [0.04, 0.16, 1]
      : [0.1, 0.62, 1] };
  }
}
