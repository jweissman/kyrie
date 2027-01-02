import type { Loosing } from '../arena-painter';
import { Bones } from './bones';
import { Joints, type Pose } from './joints';
import type { Move } from './moves';
import { Stances, type Stance } from './stances';
import { Space, type V } from './space';

export type Deed = 'strike' | 'fall' | 'cast';

// What a body does once from beginning to end, and not round and round as it goes: a blow, and a fall on its back.
export class Deeds {
  // How many moments of each are kept.
  static readonly moments: Readonly<Record<Deed, number>> = { strike: 12, fall: 8, cast: 18 };
  // A blow by its moments: when; how far round from before them the hand is, to the right; how high and how far out it
  // is; and how much of the arm is given to it.
  private static readonly blow: readonly (readonly [when: number, round: number, high: number, out: number,
    given: number])[] = [[0, 0.9, 62, 24, 0], [0.28, 1.34, 86, 28, 1], [0.5, 0, 75, 36, 1], [0.68, -0.5, 68, 36, 1],
    [0.84, 0.68, 69, 34, 0.56], [1, 0.5, 62, 24, 0]];
  // A spell cast by the left hand: when; where the hand is, to the right, before them and up; how far the chest is
  // turned after it and how far it leans; and how much of the arm is given to it. It is drawn back beside the head,
  // thrown, held out a moment, and let sink.
  private static readonly cast: readonly (readonly [when: number, right: number, before: number, high: number,
    twist: number, lean: number, given: number])[] = [[0, -5, 12, 67, 0, 0, 0], [0.26, -24, -9, 92, -0.5, -0.1, 1],
    [0.42, -25, -12, 96, -0.58, -0.13, 1], [0.5, -3, 37, 84, 0.42, 0.2, 1], [0.72, -4, 36, 82, 0.36, 0.16, 1],
    [1, -5, 12, 67, 0, 0, 0]];
  // All of that at a part of the way through.
  private static reached(part: number): readonly number[] {
    const { cast } = this, i = Math.max(1, cast.findIndex(([when]) => when >= part)), [a, b] = [cast[i - 1]!, cast[i]!];
    const t = Math.max(0, Math.min(1, (part - a[0]) / (b[0] - a[0]))), ease = t * t * (3 - 2 * t);
    return a.map((n, k) => n + (b[k]! - n) * ease);
  }
  // Where the hand that casts is: to their right, before them, and up, in parts of their height.
  static hand(part: number): V {
    const [, right, before, high] = this.reached(part) as [number, number, number, number], { tall } = this;
    return [right / tall, before / tall, high / tall];
  }
  private static readonly tall = 118;
  // A bolt let go by the left hand, in whatever they are at: when, in seconds; how far out toward it the hand is, and
  // how high; how far the chest goes after it and how far it leans; and how much of the arm is given to it. It is
  // drawn in, flung out, thrown back a little by what has left it, and let down.
  private static readonly flings: readonly (readonly [when: number, out: number, high: number, twist: number,
    lean: number, given: number])[] = [[0, 25, 84, 0, 0, 0], [0.06, 13, 91, -0.3, -0.07, 1],
    [0.1, 40, 87, 0.3, 0.12, 1],
    [0.165, 28, 97, -0.02, -0.06, 1], [0.28, 33, 88, 0.08, 0.02, 1], [0.52, 25, 74, 0, 0, 0]];
  // For how long an arm is at it.
  static readonly flung = 0.52;
  private static fling({ since, was }: Pick<Loosing, 'since' | 'was'>): readonly number[] {
    const { flings } = this, i = Math.max(1, flings.findIndex(([when]) => when >= since));
    const [a, b] = [flings[i - 1]!, flings[i]!], t = Math.max(0, Math.min(1, (since - a[0]) / (b[0] - a[0])));
    const now = a.map((n, k) => n + (b[k]! - n) * (i === 2 ? t : t * t * (3 - 2 * t)));
    return [...now.slice(0, 5), i === 1 ? Math.max(was, now[5]!) : now[5]!];
  }
  // How far out the arm is, from 0 to 1, so long since.
  static given(how: Pick<Loosing, 'since' | 'was'>): number {
    return how.since >= this.flung ? 0 : this.fling(how)[5]!;
  }
  // Toward what is behind them it goes only as far round as an arm and a chest do.
  private static round(aim: number): number { return Math.max(-2.4,
    Math.min(1.9, Math.atan2(Math.sin(aim), Math.cos(aim)))); }
  // Where that hand is, as of a casting (hand). aim: from the way that they face.
  static flinging(aim: number, how: Pick<Loosing, 'since' | 'was'>): V {
    const [, out, high] = this.fling(how) as [number, number, number], turn = this.round(aim), { tall } = this;
    return [(Math.sin(turn) * out - 4) / tall, Math.cos(turn) * out / tall, high / tall];
  }
  // Where a hand is as both are held out before them, side by side, and the chest leans into it. side: -1 for the left.
  static spread(side: number): V { const { tall } = this; return [side * 9 / tall, 38 / tall, 80 / tall]; }
  // How far round from where they face both arms go at the most, held out toward something.
  static across(aims: number): number {
    return Math.max(-1.5, Math.min(1.5, Math.atan2(Math.sin(aims), Math.cos(aims))));
  }
  // aims: how far to the right of where they face.
  static spreads(pose: Pose, given: number, aims = 0): Pose {
    const [left, right] = pose.arms, { tall } = this, [x, y, z] = this.spread(1);
    const turn = this.across(aims), c = Math.cos(turn) * tall, s = Math.sin(turn) * tall;
    const more = 1 - given;
    return { ...pose, lean: (pose.lean ?? 0) + 0.2 * given, twist: (pose.twist ?? 0) * more + 0.6 * turn * given,
      down: (pose.down ?? 0) + 2 * given,
      arms: [{ ...left, to: [y * s - x * c, y * c + x * s, z * tall], by: Math.max(given, left.to ? left.by ?? 1 : 0) },
        { ...right, to: [y * s + x * c, y * c - x * s, z * tall],
          by: Math.max(given, right.to ? right.by ?? 1 : 0) }] };
  }
  static looses(pose: Pose, aim: number, how: Pick<Loosing, 'since' | 'was'>): Pose {
    const [, , , twist, lean, given] = this.fling(how) as [number, number, number, number, number, number];
    const [left, right] = pose.arms, turn = this.round(aim), [x, y, z] = this.flinging(aim, how), { tall } = this;
    return { ...pose, lean: (pose.lean ?? 0) + lean * given,
      twist: (pose.twist ?? 0) * (1 - given) + (turn * 0.42 + twist) * given,
      look: (pose.look ?? 0) + turn * 0.3 * given,
      arms: [{ ...left, to: [x * tall, y * tall, z * tall], by: Math.max(given, left.by ?? (left.to ? 1 : 0)) },
        right] };
  }
  private static casts(stance: Stance, part: number, [move, step]: readonly [Move, number] = ['stand', 0]): Pose {
    const pose = Stances.at(stance, move, step), [left, right] = pose.arms, still = move === 'stand';
    const [x, y, z, twist, lean, given] = this.reached(part)
      .slice(1) as [number, number, number, number, number, number];
    return { ...pose, down: (pose.down ?? 0) + (still ? 3 * given : 0), lean: (pose.lean ?? 0) + lean,
      twist: (pose.twist ?? 0) * (still ? 1 : 1 - given) + twist,
      arms: [{ ...left, to: [x, y, z], by: Math.max(given, left.by ?? 1) }, right],
      feet: still ? this.set(pose.feet, given) : pose.feet };
  }
  static bones(stance: Stance, deed: Deed, part: number): Float32Array {
    if (deed === 'cast') { return Bones.of(this.casts(stance, part)); }
    return deed === 'strike' ? Bones.of(this.strikes(stance, part)) : this.falls(stance, part);
  }
  // A blow as they go: the step goes on under it, and the trunk is turned by the blow alone.
  static going(stance: Stance, move: Move, [deed, part, step]: readonly ['strike' | 'cast', number, number]):
  Float32Array {
    const does = (deed === 'cast' ? this.casts : this.strikes).bind(this, stance, part);
    return Bones.of(does([move, step]), [does([move, step - 0.05]), does([move, step - 0.09])]);
  }
  private static strikes(stance: Stance, part: number, [move, step]: readonly [Move, number] = ['stand', 0]): Pose {
    const { blow } = this, pose = Stances.at(stance, move, step), [left, right] = pose.arms;
    const i = Math.max(1, blow.findIndex(([when]) => when >= part)), [a, b] = [blow[i - 1]!, blow[i]!];
    const t = (part - a[0]) / (b[0] - a[0]), ease = t * t * (3 - 2 * t);
    const [round, high, out, given] = [1, 2, 3, 4].map(k => a[k]! + (b[k]! - a[k]!) * ease) as
      [number, number, number, number];
    if (!given) { return pose; }
    const arc: V = [10 + Math.sin(round) * out, Math.cos(round) * out, high], still = move === 'stand';
    // Both the approach and recovery start from the arm's target in this actual stance.
    const by = given + (right.to ? right.by ?? 1 : 0) * (1 - given);
    const to = right.to && by ? Space.between(right.to, arc, given / by) : arc;
    // Withdraw the free arm as the butt of a long haft crosses the body.
    const free = stance.endsWith('staff empty')
      ? { ...left, swing: left.swing - 0.36 * given, out: left.out + 0.12 * given } : left;
    return { ...pose, down: (pose.down ?? 0) + (still ? 3 * given : 0), lean: (pose.lean ?? 0) + 0.16 * given,
      twist: (pose.twist ?? 0) * (still ? 1 : 1 - given) + 0.34 * (round - 0.3) * given,
      arms: [free, { ...right, to, by }],
      feet: still ? this.set(pose.feet, given) : pose.feet,
      stroke: { rest: new Joints(0, pose).arms[1], given } };
  }
  // The left foot before them and the right behind, for whoever strikes where they stand.
  private static set([one, other]: Pose['feet'], given: number): Pose['feet'] {
    return [{ ahead: 12 * given + one.ahead * (1 - given), up: 0, wide: 2 },
      { ahead: -10 * given + other.ahead * (1 - given), up: 0, wide: 3 }];
  }
  // Struck: the chest gone back and turned from it, the head down, the left arm come up before them, and a foot behind.
  static hurt(stance: Stance): Float32Array {
    const pose = Stances.at(stance, 'stand', 0), [left, right] = pose.arms;
    return Bones.of({ ...pose, down: 8, lean: -0.42, twist: 0.5, nod: 0.42, look: -0.35,
      arms: [{ ...left, to: [-6, 20, 78], by: 0.85 }, { ...right, out: 0.5, by: 0.5 }],
      feet: [{ ahead: 9, up: 0, wide: 2 }, { ahead: -15, up: 0, wide: 4 }] });
  }
  // The body as it stands, gone over backward about its heels, and its back come to lie on the floor.
  private static falls(stance: Stance, part: number): Float32Array {
    const pose = Stances.at(stance, 'stand', 0);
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
