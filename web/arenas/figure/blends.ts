import type { ArmPose, Pose } from './joints';
import type { V } from './space';

type Told = V | number | undefined;

// A pose that is so far from one to another.
export class Blends {
  static of(a: Pose, b: Pose, t: number): Pose {
    const { arms: [left, right], feet: [one, other] } = a, { arms, feet } = b;
    return { ...this.both(this.plain(a), this.plain(b), t),
      left: this.way(a.left, b.left, t), right: this.way(a.right, b.right, t),
      arms: [this.arm(left, arms[0], t), this.arm(right, arms[1], t)],
      feet: [this.both(one, feet[0], t), this.both(other, feet[1], t)] };
  }
  private static plain({ down = 0, lean = 0, twist = 0, sway = 0, nod = 0, look = 0, breath = 0, wind = 0 }: Pose):
    Omit<Pose, 'arms' | 'feet' | 'left' | 'right'> {
    return { down, lean, twist, sway, nod, look, breath, wind };
  }
  // A hand that is brought to no place in the one is let go of it little by little.
  private static arm(a: ArmPose, b: ArmPose, t: number): ArmPose {
    const [one, other] = [a, b].map((arm): ArmPose => ({ ...arm, by: arm.to ? arm.by ?? 1 : 0 })) as [ArmPose, ArmPose];
    return this.both(one, other, t);
  }
  private static way(one: V | undefined, other: V | undefined, t: number): V | undefined {
    return one && other ? [0, 1, 2].map(i => one[i]! * (1 - t) + other[i]! * t) as unknown as V : other ?? one;
  }
  private static both<T extends object>(a: T, b: T, t: number): T {
    return Object.fromEntries(Object.keys({ ...a, ...b }).map(k => {
      const [x, y] = [a[k as keyof T] as Told, b[k as keyof T] as Told];
      const way = typeof x === 'object' || typeof y === 'object';
      return [k, way ? this.way(x as V, y as V, t) : ((x as number | undefined) ?? 0) * (1 - t)
        + ((y as number | undefined) ?? 0) * t];
    })) as T;
  }
}
