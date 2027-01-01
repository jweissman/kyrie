import type { ArmPose, FootPose, Pose } from './joints';
import type { Move } from './moves';
import type { V } from './space';

// How somebody stands by what they are; what the legs have about them; and what is in either hand.
export type Manner = 'easy' | 'learned' | 'square' | 'still';
export type Right = 'empty' | 'staff' | 'blade';
export type Left = 'empty' | 'shield' | 'light';
export type Stance = `${Manner} ${'free' | 'skirt'} ${Right} ${Left}`;
// What a manner does to the way a body is at rest.
interface Rest { down: number; lean: number; nod: number; breath: number; sway?: number; twist?: number;
  arms: readonly [Partial<ArmPose>, Partial<ArmPose>]; feet: Pose['feet'] }

// How what somebody is, wears and holds changes the way they stand and go: the same movements, each part of the body
// put otherwise over them.
export class Stances {
  static readonly plain: Stance = 'easy free empty empty';
  // A commoner with their weight on one hip and a knee loose; a mage a little bowed, one hand gathered before them; a
  // warrior square on both feet with the chest up; a mystic upright, the feet together and the hands joined, and hardly
  // breathing.
  private static readonly rests: Readonly<Record<Manner, Rest>> = {
    easy: { down: 0.8, lean: -0.03, nod: 0.03, breath: 1, sway: 2, twist: 0.08,
      arms: [{ out: 0.16 }, { swing: 0.12, bend: 0.26 }],
      feet: [{ ahead: 6, up: 0, wide: 3 }, { ahead: -1, up: 0 }] },
    learned: { down: 0.5, lean: 0.03, nod: 0.12, breath: 0.8, arms: [{ to: [-5, 12, 67] }, {}],
      feet: [{ ahead: 2, up: 0 }, { ahead: -1, up: 0 }] },
    square: { down: 1.8, lean: -0.07, nod: 0.02, breath: 1, arms: [{ out: 0.34, bend: 0.5, turn: 0.2 },
      { out: 0.34, bend: 0.5, turn: 0.2 }],
      feet: [{ ahead: 4, up: 0, wide: 5.5 }, { ahead: -3, up: 0, wide: 5.5 }] },
    still: { down: 0.2, lean: 0, nod: 0.08, breath: 0.35, arms: [{ to: [-2, 13, 63] }, { to: [2, 13.5, 61] }],
      feet: [{ ahead: 1, up: 0, wide: -2.5 }, { ahead: 1, up: 0, wide: -2.5 }] } };
  static of(stance: Stance, move: Move, pose: Pose): Pose {
    const [manner, legs, right, left] = stance.split(' ') as [Manner, string, Right, Left];
    let own = move === 'stand' ? this.rested(this.rests[manner], pose) : pose;
    if (legs === 'skirt') { own = this.skirted(own); }
    if (right !== 'empty') { own = this.holding(right, move, own); }
    return left === 'shield' ? this.shielded(move, own) : left === 'light' ? this.raised(move, own) : own;
  }
  private static rested({ breath, arms, ...rest }: Rest, pose: Pose): Pose {
    const [left, right] = pose.arms, full = (pose.breath ?? 0) * breath;
    return { ...pose, ...rest, lean: rest.lean - 0.012 * full, breath: full,
      arms: [{ ...left, ...arms[0] }, { ...right, ...arms[1] }] };
  }
  // A shorter step in a long skirt.
  private static skirted(pose: Pose): Pose {
    return { ...pose, down: (pose.down ?? 0) * 0.7, feet: [this.short(pose.feet[0]), this.short(pose.feet[1])] };
  }
  private static short({ ahead, up, toe = 0, wide }: FootPose): FootPose {
    return { ahead: ahead * 0.72, up: up * 0.55, toe: toe * 0.8, wide };
  }
  // Where a thing in the right hand is held, how far the hand keeps to it, and the way the thing stands from it: to the
  // right, before them, and up. A staff is upright beside them at rest, its foot on the floor, and carried by its
  // middle as they go; a blade is held low, its point before them, and trails behind a run.
  private static readonly held: Readonly<Record<'staff' | 'blade', Readonly<Record<Move, readonly [V, number, V]>>>> = {
    staff: { stand: [[23, 13, 61], 1, [0, 0, 1]], walk: [[23, 12, 63], 0.8, [0.04, 0.16, 1]],
      run: [[23, 12, 63], 0.8, [0.1, 0.62, 1]] },
    blade: { stand: [[26, 8, 58], 1, [0.2, 0.72, -0.5]], walk: [[24, 6, 58], 0.6, [0.15, 0.8, -0.4]],
      run: [[25, 2, 64], 0.45, [0.45, -0.85, 0.1]] } };
  private static holding(right: 'staff' | 'blade', move: Move, pose: Pose): Pose {
    const [left, own] = pose.arms, [to, by, way] = this.held[right][move];
    return { ...pose, arms: [left, { ...own, to, by }], right: way };
  }
  // A light held up before them on their left, clear of their face, which gives a little with the arm's swing.
  private static raised(move: Move, pose: Pose): Pose {
    const [left, right] = pose.arms;
    return { ...pose, arms: [{ ...left, to: [-21, 15, 66], by: move === 'stand' ? 1 : 0.8 }, right] };
  }
  // The fore-arm across them, with the shield on its outer side.
  private static shielded(move: Move, pose: Pose): Pose {
    const [left, right] = pose.arms, still = move === 'stand';
    return { ...pose, arms: [{ swing: (still ? 0.1 : 0.25) + left.swing * 0.25, out: 0.34, bend: still ? 1.15 : 1.35,
      turn: 0.75 }, right] };
  }
}
