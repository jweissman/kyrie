import type { ArmPose, Pose } from './joints';
import { Moves, type Move } from './moves';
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
  // As somebody in a stance is at a moment of a movement.
  static at(stance: Stance, move: Move, part: number): Pose {
    return this.of(stance, move, Moves.of(move, part, stance.includes(' skirt ')));
  }
  static of(stance: Stance, move: Move, pose: Pose): Pose {
    const [manner, legs, right, left] = stance.split(' ') as [Manner, string, Right, Left];
    let own = move === 'stand' ? this.rested(this.rests[manner], pose) : pose;
    if (legs === 'skirt') { own = { ...own, down: (own.down ?? 0) * 0.8 }; }
    if (right !== 'empty') { own = this.holding(right, move, own); }
    return left === 'shield' ? this.shielded(move, own) : left === 'light' ? this.raised(move, own) : own;
  }
  private static rested({ breath, arms, ...rest }: Rest, pose: Pose): Pose {
    const [left, right] = pose.arms, full = (pose.breath ?? 0) * breath;
    return { ...pose, ...rest, lean: rest.lean - 0.012 * full, breath: full,
      arms: [{ ...left, ...arms[0] }, { ...right, ...arms[1] }] };
  }
  // How far down a staff the hand is that holds it by its middle (ArmsMesh).
  private static readonly foot = 58;
  // Where a thing in the right hand is held, how far the hand keeps to it, and the way the thing stands from it: to the
  // right, before them, and up. A blade is held low, its point before them.
  private static readonly blade: Readonly<Record<'stand' | 'walk', readonly [V, number, V]>> = {
    stand: [[26, 8, 58], 1, [0.2, 0.72, -0.5]], walk: [[24, 6, 58], 0.6, [0.15, 0.8, -0.4]] };
  private static holding(right: 'staff' | 'blade', move: Move, pose: Pose): Pose {
    const [left, own] = pose.arms, [to, by, way] = move === 'run' ? this.carried(right, pose) : right === 'staff'
      ? this.staff(move, pose) : this.blade[move];
    return { ...pose, arms: [left, { ...own, to, by }], right: way };
  }
  // At a run the fore-arm comes half down before them, and what is in the fist stands square to it: aslant, its head
  // before them and up, and rising and falling a little as the arm goes.
  private static carried(right: 'staff' | 'blade', { arms: [, { swing }], down = 0 }: Pose): readonly [V, number, V] {
    const by = (swing + 0.12) / 0.78, [before, far, slant] = right === 'staff' ? [13, 6, 0.74] : [11, 9, 0.6];
    const over = slant - 0.13 * by;
    return [[23, before + far * by, 57 + 2.5 * by - down], 1, [right === 'staff' ? -0.2 : 0.45, Math.sin(over),
      Math.cos(over)]];
  }
  // A staff is upright beside them at rest, its foot on the floor. At a walk it goes with the left foot: set down
  // before them as that is, leant on, and left behind.
  private static staff(move: Move, { feet: [{ ahead, up }] }: Pose): readonly [V, number, V] {
    if (move === 'stand') { return [[23, 17, 62], 1, [0, 0, 1]]; }
    const before = 13 + ahead * 0.3, lean = before - (12 + ahead), out = 2, { foot } = this;
    const high = Math.sqrt(foot ** 2 - lean ** 2 - out ** 2);
    return [[23, before, high + 2 + up * 0.7], 1, [-out, lean, high]];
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
