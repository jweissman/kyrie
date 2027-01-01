import { Blends } from './blends';
import { Bones } from './bones';
import type { FootPose, Pose } from './joints';
import { Stances, type Stance } from './stances';

// A moment of a foot as they come to a stand: when, of the whole of it; how far before the hips, how high, and its toe.
type Comes = readonly [when: number, ahead: number, up: number, toe: number];

// How a run ends where it stops, and how one turns about in it: a body has its weight still when its place has come to
// rest, and is brought up by its feet.
export class Halts {
  // How many moments of a stop are kept, and how long it is, in seconds; and how many of a step it may begin from.
  static readonly moments = 14;
  static readonly lasts = 0.46;
  static readonly steps = 24;
  // How much of it ago a light cloth still hangs, and a heavy one.
  private static readonly late = [0.1, 0.2] as const;
  // The foot that comes down before them holds them there, until the other is under them, and is then drawn in; the
  // other is set down behind on its toe, and brought up.
  private static readonly holds: readonly Comes[] = [[0.16, 18, 0, 0], [0.6, 18, 0, 0], [0.76, 10, 3, -0.15]];
  private static readonly brings: readonly Comes[] = [[0.24, -15, 2.5, -0.35], [0.36, -14, 2.5, -0.35],
    [0.5, -5, 4, -0.2]];
  static bones(stance: Stance, step: number, part: number): Float32Array {
    const [one, two] = this.late.map(ago => this.at(stance, step, part - ago)) as [Pose, Pose];
    return Bones.of(this.at(stance, step, part), [one, two]);
  }
  static eased(t: number): number { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); }
  // step: where of a double step they were as they stopped. What was before that is the run itself.
  static at(stance: Stance, step: number, part: number): Pose {
    const runs = Stances.at(stance, 'run', step + Math.min(0, part) * 0.8), rest = Stances.at(stance, 'stand', 0);
    if (part <= 0) { return runs; }
    // Which foot is on the floor before them, or comes down next: the left does at the beginning of a step.
    const left = ((step + 0.44) % 1 + 1) % 1 > 0.5, { eased, holds, brings } = this;
    const sinks = Math.sin(Math.PI * Math.min(1, part / 0.62)) ** 1.5,
      { down = 0, lean = 0, wind = 0, ...own } = Blends.of(runs, rest, eased(part / 0.55));
    return { ...own, down: down + 7 * sinks, lean: lean - 0.2 * sinks, wind: wind * (1 - part),
      feet: [this.foot([runs.feet[0], rest.feet[0]], left ? holds : brings, part),
        this.foot([runs.feet[1], rest.feet[1]], left ? brings : holds, part)] };
  }
  private static foot([from, to]: readonly [FootPose, FootPose], way: readonly Comes[], part: number): FootPose {
    const all: Comes[] = [[0, from.ahead, from.up, from.toe ?? 0], ...way,
      [way === this.holds ? 0.94 : 0.66, to.ahead, 0, 0], [1.01, to.ahead, 0, 0]];
    const i = Math.min(all.length - 2, all.findLastIndex(s => s[0] <= part)), [a, b] = [all[i]!, all[i + 1]!];
    const t = (part - a[0]) / (b[0] - a[0]), [ahead, up, toe] = [1, 2, 3].map(k => a[k]! + (b[k]! - a[k]!) * t) as
      [number, number, number];
    return { ahead, up, toe, wide: (to.wide ?? 0) * this.eased(part) };
  }
  // Low over both feet, which are set wide apart, the arms out: a body that goes the one way, and is turned the other.
  static turns(stance: Stance): Float32Array { return Bones.of(this.about(stance)); }
  static about(stance: Stance): Pose {
    const runs = Stances.at(stance, 'run', 0.03), [left, right] = runs.arms;
    return { ...runs, down: 12.5, lean: 0.3, twist: 0.25, sway: 0, nod: -0.12,
      arms: [{ ...left, swing: -0.2, out: 0.75, bend: 0.9 }, { ...right, out: 0.5 }],
      feet: [{ ahead: 10, up: 0, wide: 5, turn: -0.2 }, { ahead: -13, up: 1, toe: -0.2, wide: 6, turn: 0.4 }] };
  }
}
