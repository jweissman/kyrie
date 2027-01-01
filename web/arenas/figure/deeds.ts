import { Bones } from './bones';
import type { Pose } from './joints';
import { Moves, type Move } from './moves';
import { Stances, type Stance } from './stances';
import type { V } from './space';

export type Deed = 'strike' | 'fall';

// What a body does once from beginning to end, and not round and round as it goes: a blow, and a fall on its back.
export class Deeds {
  // How many moments of each are kept.
  static readonly moments: Readonly<Record<Deed, number>> = { strike: 12, fall: 8 };
  // A blow by its moments: when; how far round from before them the hand is, to the right; how high and how far out it
  // is; and how much of the arm is given to it.
  private static readonly blow: readonly (readonly [when: number, round: number, high: number, out: number,
    given: number])[] = [[0, 0.9, 62, 24, 0], [0.22, 1.75, 92, 26, 1], [0.5, 0, 84, 33, 1], [0.68, -1.15, 70, 28, 1],
    [1, 0.5, 62, 24, 0]];
  static bones(stance: Stance, deed: Deed, part: number): Float32Array {
    return deed === 'strike' ? Bones.of(this.strikes(stance, part)) : this.falls(stance, part);
  }
  // A blow as they go: the step goes on under it, and the trunk is turned by the blow alone.
  static going(stance: Stance, move: Move, [blow, step]: readonly [number, number]): Float32Array {
    const pose = this.strikes(stance, blow, [move, step]);
    return Bones.of(pose, [this.strikes(stance, blow, [move, step - 0.05]), this.strikes(stance, blow,
      [move, step - 0.09])]);
  }
  private static strikes(stance: Stance, part: number, [move, step]: readonly [Move, number] = ['stand', 0]): Pose {
    const { blow } = this, pose = Stances.of(stance, move, Moves.of(move, step)), [left, right] = pose.arms;
    const i = Math.max(1, blow.findIndex(([when]) => when >= part)), [a, b] = [blow[i - 1]!, blow[i]!];
    const t = (part - a[0]) / (b[0] - a[0]), ease = t * t * (3 - 2 * t);
    const [round, high, out, given] = [1, 2, 3, 4].map(k => a[k]! + (b[k]! - a[k]!) * ease) as
      [number, number, number, number];
    const to: V = [10 + Math.sin(round) * out, Math.cos(round) * out, high], own: V = pose.right ?? [0, 0.6, -0.6];
    const way: V = [Math.sin(round), Math.cos(round), 0.25], still = move === 'stand';
    return { ...pose, down: (pose.down ?? 0) + (still ? 3 * given : 0), lean: (pose.lean ?? 0) + 0.16 * given,
      twist: (pose.twist ?? 0) * (still ? 1 : 1 - given) + 0.34 * (round - 0.3) * given,
      arms: [left, { ...right, to, by: Math.max(given, right.by ?? 0) }],
      feet: still ? this.set(pose.feet, given) : pose.feet,
      right: own.map((n, k) => n + (way[k]! - n) * given) as unknown as V };
  }
  // The left foot before them and the right behind, for whoever strikes where they stand.
  private static set([one, other]: Pose['feet'], given: number): Pose['feet'] {
    return [{ ahead: 12 * given + one.ahead * (1 - given), up: 0, wide: 2 },
      { ahead: -10 * given + other.ahead * (1 - given), up: 0, wide: 3 }];
  }
  // Struck: the chest gone back and turned from it, the head down, the left arm come up before them, and a foot behind.
  static hurt(stance: Stance): Float32Array {
    const pose = Stances.of(stance, 'stand', Moves.of('stand', 0)), [left, right] = pose.arms;
    return Bones.of({ ...pose, down: 8, lean: -0.42, twist: 0.5, nod: 0.42, look: -0.35,
      arms: [{ ...left, to: [-6, 20, 78], by: 0.85 }, { ...right, out: 0.5, by: 0.5 }],
      feet: [{ ahead: 9, up: 0, wide: 2 }, { ahead: -15, up: 0, wide: 4 }] });
  }
  // The body as it stands, gone over backward about its heels, and its back come to lie on the floor.
  private static falls(stance: Stance, part: number): Float32Array {
    const pose = Stances.of(stance, 'stand', Moves.of('stand', 0));
    const rows = Bones.of({ ...pose, nod: 0.1, down: 2 + 9 * part * (1 - part) * 4 });
    const over = part * part * Math.PI / 2, [c, s] = [Math.cos(over), Math.sin(over)];
    for (let bone = 0; bone < Bones.many; bone++) {
      for (let k = 0; k < 4; k++) {
        const [x, z] = [bone * 12 + k, bone * 12 + 8 + k], [was, up] = [rows[x]!, rows[z]!];
        [rows[x], rows[z]] = [was * c - up * s, was * s + up * c];
      }
      rows[bone * 12 + 11]! += 9 * s;
    }
    return rows;
  }
}
