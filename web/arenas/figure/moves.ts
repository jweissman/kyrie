import type { ArmPose, FootPose, Pose } from './joints';
import { Lofts } from './lofts';

export type Move = 'stand' | 'walk' | 'run';
// A moment of a step: when, of the whole double step; how far the foot is before the hips, how high, and its toe.
type Step = readonly [when: number, ahead: number, up: number, toe: number];

// The movements of a body, each told by its moments as angles and as where the feet are, and smooth between them.
export class Moves {
  static readonly all: readonly Move[] = ['stand', 'walk', 'run'];
  // How many moments of each are drawn and kept; how long one goes about, in seconds; and how far over the floor it
  // goes meanwhile, in squares, which is as whoever walks an arena does (ArenaGait).
  static readonly moments: Readonly<Record<Move, number>> = { stand: 8, walk: 24, run: 24 };
  static readonly lasts: Readonly<Record<Move, number>> = { stand: 4.2, walk: 0.57, run: 0.5 };
  static readonly goes: Readonly<Record<Move, number>> = { stand: 0, walk: 1.15, run: 3.4 };
  // A foot through a double step, from when it comes down. A run is so fast that it is on the floor for a sixth of it.
  private static readonly walks: readonly Step[] = [[0, 19, 0, 0.3], [0.07, 16, 0, 0], [0.3, 0, 0, 0],
    [0.5, -16, 0.5, -0.2],
    [0.6, -22, 4, -0.7], [0.72, -14, 9, -0.7], [0.84, 4, 7, -0.1], [0.94, 18, 3, 0.25]];
  // Both are off it between, and then the lower of them is never far from it: this is a run, and no leap.
  private static readonly runs: readonly Step[] = [[0, 21, 0, 0.12], [0.07, -2, 0, 0], [0.14, -26, 2, -0.5],
    [0.2, -38, 9, -1.1], [0.3, -38, 24, -1.3], [0.43, -20, 29, -1.1], [0.55, 6, 21, -0.4], [0.65, 23, 12, 0],
    [0.75, 29, 4.5, 0.15], [0.88, 28, 1.5, 0.2]];
  static of(move: Move, part: number): Pose {
    return move === 'stand' ? this.stands(part) : this.going(part, move === 'run');
  }
  // At rest: the chest up, the arms at the sides, one foot a little before the other, and a breath.
  private static stands(part: number): Pose {
    const breath = 0.5 - 0.5 * Math.cos(part * 2 * Math.PI), arm: ArmPose = { swing: 0.03, out: 0.13 + 0.015 * breath,
      bend: 0.14 };
    return { down: 0.5, lean: -0.05 - 0.012 * breath, nod: 0.03, breath,
      arms: [arm, { ...arm, swing: 0.07, bend: 0.18 }],
      feet: [{ ahead: -1, up: 0 }, { ahead: 3, up: 0 }] };
  }
  private static going(part: number, runs: boolean): Pose {
    const feet = [0, 0.5].map(off => this.foot(runs ? this.runs : this.walks, part + off)) as [FootPose, FootPose];
    // The arms go against the feet, and the shoulders against the hips: in a run, as far as a robe's sleeve has room
    // to under a cloak.
    const apart = (feet[1].ahead - feet[0].ahead) / (runs ? 54 : 40),
      bob = Math.cos((part - (runs ? 0.09 : 0.02)) * 4 * Math.PI);
    
    return { down: runs ? 5.6 + 1.8 * bob : 2 + bob, lean: runs ? 0.33 : 0.03, twist: -apart * (runs ? 0.3 : 0.16),
      nod: runs ? -0.06 : 0.02, breath: 0.5, wind: runs ? 1 : 0.25,
        arms: [this.arm(apart, runs), this.arm(-apart, runs)],
      feet };
  }
    private static arm(by: number, runs: boolean): ArmPose {
    return runs ? { swing: by * 0.72 - 0.16, out: 0.18, bend: 1.3 + 0.3 * by }
      : { swing: by * 0.42 - 0.02, out: 0.12, bend: 0.22 + 0.22 * Math.max(0, by) };
  }
  private static foot(steps: readonly Step[], part: number): FootPose {
    const at = (part % 1 + 1) % 1, n = steps.length, i = steps.findLastIndex(s => s[0] <= at);
    const four = [-1, 0, 1, 2].map((k): Step => {
      const [when, ...own] = steps[(i + k + n) % n]!;
      return [when + Math.floor((i + k) / n), ...own];
    }), t = (at - four[1]![0]) / (four[2]![0] - four[1]![0]);
    const [ahead, up, toe] = [1, 2, 3].map(k => Lofts.curve(four.map(s => s[k]!), t));
    return { ahead: ahead!, up: Math.max(0, up!), toe };
  }
}
