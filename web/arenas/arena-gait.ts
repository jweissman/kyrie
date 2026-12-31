// A double step at some pace: how far it covers, in squares (whole); how much of it each foot is down for (down); how
// far the foot is carried over by the body while it is (carried); and how much of it is a jog and not a walk.
export interface Gait { whole: number; down: number; carried: number; jog: number }

// How somebody goes, from a walk at a slow pace to a light jog at their full one. The reach comes of the leg as it is
// drawn, which is shorter than the floor beneath it, seen from above: at a jog the ground is covered with both feet off
// it, and not by longer legs; and at a walk a foot slips a little on its spot, which shows less than a split.
export class ArenaGait {
  private static readonly walk = { whole: 1.15, down: 0.5, carried: 0.42 } as const;
  private static readonly run = { whole: 3.4, down: 0.13, carried: 0.44 } as const;
  // Where a foot is, before the hip or behind it, and how high, from the time it lifts until it is set down again: the
  // heel lifted well behind at a jog, the knee brought through bent, and the foot in front kept low.
  private static readonly swings = { walk: [[-0.21, 0], [-0.2, 0.07], [0, 0.06], [0.2, 0.03], [0.21, 0]],
    jog: [[-0.22, 0], [-0.36, 0.2], [-0.12, 0.22], [0.24, 0.12], [0.28, 0.04], [0.22, 0]] } as const;
  static of(pace: number): Gait {
    const { walk, run } = this, part = Math.max(0, Math.min(1, (pace - 0.35) / 0.4)), jog = part * part * (3 - 2 * part);
    const mix = (a: number, b: number) => a + (b - a) * jog;
    return { whole: mix(walk.whole, run.whole), down: mix(walk.down, run.down), carried: mix(walk.carried, run.carried), jog };
  }
  // Where a foot is so many double steps on: before the hip or behind it, and how high off the floor, in squares.
  static foot(gone: number, { down, carried, jog }: Gait, left: boolean): { ahead: number; up: number } {
    const into = ((gone + (left ? 0.5 : 0)) % 1 + 1) % 1;
    if (into < down) { return { ahead: carried * (0.5 - into / down), up: 0 }; }
    const part = (into - down) / (1 - down), { walk, jog: run } = this.swings, [a, b] = [this.along(walk, part), this.along(run, part)];
    return { ahead: a[0] + (b[0] - a[0]) * jog, up: Math.max(0, a[1] + (b[1] - a[1]) * jog) };
  }
  // How far the body has risen: least as a foot is under it, most between the two.
  static rise(gone: number, { down, jog }: Gait): number {
    return (0.02 + 0.05 * jog) * (0.5 - 0.5 * Math.cos((gone - down / 2) * 4 * Math.PI));
  }
  // A smooth way through some points, evenly gone along.
  private static along(points: readonly (readonly [number, number])[], part: number): [number, number] {
    const at = part * (points.length - 1), i = Math.min(points.length - 2, Math.floor(at)), t = at - i;
    const [p, q, r, s] = [points[Math.max(0, i - 1)]!, points[i]!, points[i + 1]!, points[Math.min(points.length - 1, i + 2)]!];
    const one = (n: 0 | 1) => q[n] + t / 2 * (r[n] - p[n] + t * (2 * p[n] - 5 * q[n] + 4 * r[n] - s[n]
      + t * (3 * (q[n] - r[n]) + s[n] - p[n])));
    return [one(0), one(1)];
  }
}
